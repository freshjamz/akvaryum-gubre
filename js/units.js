// Bütün birim dönüşümleri bu dosyadadır. Başka dosya kendi dönüşümünü yapmaz.
// Atom ağırlıkları: IUPAC standart değerleri (yuvarlanmış).
export const AW = { H: 1.008, N: 14.007, O: 15.999, P: 30.974, S: 32.06, K: 39.098, Mg: 24.305, Ca: 40.078, Fe: 55.845 };

const H2O = 2 * AW.H + AW.O;
const NO3 = AW.N + 3 * AW.O;
const PO4 = AW.P + 4 * AW.O;
const SO4 = AW.S + 4 * AW.O;

export const MW = {
  NO3, PO4, SO4,
  P2O5: 2 * AW.P + 5 * AW.O,
  K2O: 2 * AW.K + AW.O,
  MgO: AW.Mg + AW.O,
  CaO: AW.Ca + AW.O,
  KNO3: AW.K + NO3,
  KH2PO4: AW.K + 2 * AW.H + PO4,
  K2SO4: 2 * AW.K + SO4,
  MgSO4_7H2O: AW.Mg + SO4 + 7 * H2O,
  CaSO4_2H2O: AW.Ca + SO4 + 2 * H2O,
};

// Uygulamanın içeride kullandığı besin biçimleri.
export const NUTRIENTS = ['NO3', 'PO4', 'K', 'Fe', 'Mg', 'Ca', 'Cu'];

// Etiketteki biçim -> [içerideki biçim, çarpan]
export const LABEL_FORMS = {
  NO3: ['NO3', 1],
  N: ['NO3', NO3 / AW.N],
  PO4: ['PO4', 1],
  P: ['PO4', PO4 / AW.P],
  P2O5: ['PO4', (2 * PO4) / MW.P2O5],
  K: ['K', 1],
  K2O: ['K', (2 * AW.K) / MW.K2O],
  Fe: ['Fe', 1],
  Mg: ['Mg', 1],
  MgO: ['Mg', AW.Mg / MW.MgO],
  Ca: ['Ca', 1],
  CaO: ['Ca', AW.Ca / MW.CaO],
  Cu: ['Cu', 1],
};

export const UNITS = ['%', 'mg/ml', 'g/L', 'mg/L'];

// DIY tuzların ağırlıkça besin oranı (0-1). Veritabanındaki yüzdeler bununla test edilir.
export const SALT_FRACTIONS = {
  KNO3: { NO3: NO3 / MW.KNO3, K: AW.K / MW.KNO3 },
  KH2PO4: { PO4: PO4 / MW.KH2PO4, K: AW.K / MW.KH2PO4 },
  K2SO4: { K: (2 * AW.K) / MW.K2SO4 },
  MgSO4_7H2O: { Mg: AW.Mg / MW.MgSO4_7H2O },
  CaSO4_2H2O: { Ca: AW.Ca / MW.CaSO4_2H2O },
};

export function toInternal(form, value) {
  const f = LABEL_FORMS[form];
  if (!f) throw new Error('Bilinmeyen besin biçimi: ' + form);
  return { besin: f[0], deger: value * f[1] };
}

// 1 ml (sıvı) veya 1 g (toz) gübrenin verdiği besin, mg.
// '%' sıvıda ağırlıkça yüzdedir: yoğunluk (g/ml) gerekir; yoksa 1.0 varsayılır.
export function mgPerUnit(value, unit, tur, yogunluk) {
  switch (unit) {
    case '%': return tur === 'toz' ? value * 10 : value * 10 * (yogunluk ?? 1);
    case 'mg/ml':
    case 'g/L': return value;
    case 'mg/L': return value / 1000;
    default: throw new Error('Bilinmeyen birim: ' + unit);
  }
}

// Bir gübre kaydını içerideki besinlere çevirir: { mg: {NO3: mg/birim, ...}, densityAssumed }
export function fertProfile(f) {
  const mg = {};
  let densityAssumed = false;
  for (const r of f.icerik || []) {
    const { besin, deger } = toInternal(r.besin, Number(r.deger));
    mg[besin] = (mg[besin] || 0) + mgPerUnit(deger, r.birim, f.tur, f.yogunluk);
    if (r.birim === '%' && f.tur === 'sivi' && f.yogunluk == null) densityAssumed = true;
  }
  return { mg, densityAssumed };
}

// mg ve litreden ppm (mg/L).
export const ppm = (mg, litre) => mg / litre;
