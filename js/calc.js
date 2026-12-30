// Doz hesabı. Formüller docs/HESAP_MODELI.md ile birebir aynıdır.
import { fertProfile } from './units.js';

export const LEAD_ORDER = ['PO4', 'NO3', 'Fe', 'Mg', 'Ca', 'K'];
// Fazlası bitkiye/yosuna zarar vermeyen besinler; birlikte olduklarında dozu sınırlamazlar.
const TOLERANT = new Set(['K', 'Ca', 'Mg']);
const SCORE = { az: 0, orta: 0.5, sik: 1, yavas: 0, hizli: 1 };
// [doğrulanmadı] uyarı eşikleri; EI üst sınırı %50 su değişimiyle (30/0.5=60, 6/0.5=12) uyarı vermesin diye seçildi.
const ACCUM_LIMIT = { NO3: 60, PO4: 12, Fe: 1.5 };
// Başka gübrenin tamamladığı besin, bu gübre yüzünden "uygun" bandını (hedefin 1.25 katı) aşmasın; payı yuvarlama için 1.24.
const OVER_LIMIT = 1.24;

export function netVolume(t) {
  return t.net > 0 ? Number(t.net) : (Number(t.brut) || 0) * (Number(t.netYuzde) || 80) / 100;
}

export function lightLevel(isik = {}) {
  const par = Number(isik.par);
  if (par > 0) return par < 30 ? 'dusuk' : par <= 60 ? 'orta' : 'yuksek';
  return isik.seviye || 'orta';
}

export function suggestMethod(co2, light) {
  if (co2 === 'basincli') return light === 'dusuk' ? 'PPS' : 'EI';
  if (co2 === 'likit') return light === 'yuksek' ? 'PPS' : 'LEAN';
  return 'LOWTECH';
}

const LIGHT_INDEX = { dusuk: 0, orta: 1, yuksek: 2 };
// Bitkinin istediğinden az ışık alan bitki yavaş büyür, az besin tüketir.
// [doğrulanmadı] her ışık basamağı eksiği büyüme puanını 0.5 düşürür (hızlı → orta → yavaş).
export function lightGap(plant, light) {
  return Math.max(0, (LIGHT_INDEX[plant.isik] ?? 1) - (LIGHT_INDEX[light] ?? 1));
}

export function plantLoad(density, plants, light) {
  const g = (p) => Math.max(0, SCORE[p.buyume] - (light ? 0.5 * lightGap(p, light) : 0));
  const growth = plants.length ? plants.reduce((s, p) => s + g(p), 0) / plants.length : 0.5;
  return ((SCORE[density] ?? 0.5) + growth) / 2;
}

// Günlük ışık (şiddet × süre) arttıkça bitki daha çok besin tüketir. Orta ışık (PAR 45), 8 saat = 1.
// Yöntemin hedefleri zaten ışığa göre ayrıysa (PPS-Pro) şiddet ikinci kez sayılmaz, yalnızca süre sayılır.
// [doğrulanmadı] doğrusal ilişki ve seviyelerin temsilî PAR değerleri bizim seçimimizdir.
const LEVEL_PAR = { dusuk: 20, orta: 45, yuksek: 80 };
export function lightFactor(isik = {}, method = {}) {
  const sure = (Number(isik.saat) || 8) / 8;
  if (method.hedefIsik) return sure;
  return (sure * (Number(isik.par) || LEVEL_PAR[lightLevel(isik)])) / LEVEL_PAR.orta;
}

// Bitkiye özel besin ihtiyacı: bitki kaydındaki ihtiyac çarpanı; yoksa kırmızı bitkide Fe × RED_FE.
// [doğrulanmadı] Kırmızı bitkilerin rengi için demir genelde aralığın üstünde verilir; 1.5 kat bizim seçimimizdir.
// Işığı yetmeyen kırmızı bitki renklenmez, ekstra demir verilmez. Düşük ışık bitkilerinin (Bucephalandra, Cryptocoryne gibi)
// kırmızısı genetiktir, demirle değişmez; onlara da verilmez.
const RED_FE = 1.5;
const redFe = (p, light) => p.kirmizi && p.isik !== 'dusuk' && !lightGap(p, light);
export function plantNeeds(plants, light) {
  const out = {};
  if (!plants.length) return out;
  const nutrients = new Set(plants.flatMap((p) => Object.keys(p.ihtiyac || {})));
  if (plants.some((p) => redFe(p, light))) nutrients.add('Fe');
  for (const n of nutrients) {
    const m = plants.reduce((s, p) => s + (p.ihtiyac?.[n] ?? (n === 'Fe' && redFe(p, light) ? RED_FE : 1)), 0) / plants.length;
    if (m !== 1) out[n] = m;
  }
  return out;
}

export function targetsFor(method, light, load) {
  const table = method.hedefIsik ? method.hedefIsik[light] : method.hedef;
  const out = {};
  for (const [n, r] of Object.entries(table)) {
    const [lo, hi] = r.aralik;
    out[n] = { deger: lo + load * (hi - lo), aralik: r.aralik, dogrulandi: r.dogrulandi };
  }
  return out;
}

export function defaultLead(mg) {
  if (mg.NO3 > 0 && mg.Fe > 0) return 'NO3'; // hepsi bir arada gübre
  return LEAD_ORDER.find((n) => mg[n] > 0) || null;
}

export function status(effective, target) {
  const r = effective / target;
  return r < 0.8 ? 'eksik' : r <= 1.25 ? 'uygun' : r <= 2 ? 'fazla' : 'cokFazla';
}

// Katalogdaki bir ürün sonradan elle düzenlenmiş bir kayda bağlanırsa (eslesme), eski seçimi yeni kayda taşır.
// Seçimi değişen tank varsa true döner.
export function migrateSelections(tanklar, ferts) {
  const ids = new Set(ferts.map((f) => f.id));
  const alias = new Map(ferts.flatMap((f) => (f.eslesme || []).map((k) => ['m-' + k, f.id])));
  let changed = false;
  for (const tk of tanklar) {
    const next = [];
    for (const g of tk.gubreler) {
      const id = !ids.has(g.id) && alias.has(g.id) ? alias.get(g.id) : g.id;
      if (id !== g.id) changed = true;
      // DIY tuzlar (diy-*) veritabanından kaldırıldı; kullanıcı kendi kaydı yoksa seçimden düşer.
      if (!ids.has(id) && id.startsWith('diy-')) { changed = true; continue; }
      if (!next.some((x) => x.id === id)) next.push({ ...g, id });
    }
    tk.gubreler = next;
  }
  return changed;
}

const leadIndex =(l) => (l ? LEAD_ORDER.indexOf(l) : LEAD_ORDER.length);

// tank: kayıtlı akvaryum; methods: methods.json; ferts: tankta seçili gübre kayıtları; plants: plants.json
export function computePlan({ tank, methods, ferts, plants }) {
  const V = netVolume(tank);
  if (!(V > 0)) return { hata: 'hacimYok' };
  const w = (Number(tank.suDegisimi) || 0) / 100;
  const light = lightLevel(tank.isik);
  const co2 = tank.co2?.tip || 'yok';
  const onerilen = suggestMethod(co2, light);
  const methodId = tank.yontem && tank.yontem !== 'otomatik' ? tank.yontem : onerilen;
  const method = methods[methodId];
  const chosen = plants.filter((p) => (tank.bitkiler || []).includes(p.id));
  const load = Math.min(1, plantLoad(tank.yogunluk, chosen, light) * lightFactor(tank.isik, method));
  const targets = targetsFor(method, light, load);
  // Hedef, seçili bitkilerin ortalama özel ihtiyacıyla çarpılır (ör. kırmızı bitkilerin yarısıysa Fe × 1.25).
  const needs = plantNeeds(chosen, light);
  for (const [n, m] of Object.entries(needs)) if (targets[n]) targets[n] = { ...targets[n], deger: targets[n].deger * m, carpan: m };
  const tap = tank.musluk || {};
  const tapContrib = (n) => w * (Number(tap[n]) || 0);

  const required = {};
  for (const n of Object.keys(targets)) required[n] = Math.max(0, targets[n].deger - tapContrib(n));

  const warnings = [];
  const added = {};
  const doses = [];
  const empty = ferts.filter((f) => !f.icerik?.length);
  if (empty.length) warnings.push({ kod: 'icerikYok', gubreler: empty.map((f) => f.ad) });

  const items = ferts
    .filter((f) => f.icerik?.length)
    .map((f) => {
      const p = fertProfile(f);
      const sel = (tank.gubreler || []).find((g) => g.id === f.id);
      const lead = sel?.ana && p.mg[sel.ana] > 0 ? sel.ana : defaultLead(p.mg);
      return { f, p, lead, elle: sel?.doz > 0 ? sel.doz : null };
    })
    // Elle dozlu gübreler önce eklenir; diğerleri kalan eksiği tamamlar.
    .sort((a, b) => (b.elle ? 1 : 0) - (a.elle ? 1 : 0) || leadIndex(a.lead) - leadIndex(b.lead));

  for (const it of items) {
    const { f, p } = it;
    const userLead = (tank.gubreler || []).find((g) => g.id === f.id)?.ana;
    // Kullanıcı seçmediyse: hedefi olan besinlerden, hedefine en küçük dozla ulaşan (sınırlayan) besin.
    // Böylece varsayılan dozda hiçbir besin hedefini aşmaz.
    const dose = (n) => (Math.max(0, required[n] - (added[n] || 0)) * V) / p.mg[n];
    const withTarget = Object.keys(p.mg).filter((n) => p.mg[n] > 0 && required[n] != null);
    // Musluk suyu hedefi zaten karşılıyorsa (required 0) o besin dozu kilitlemez; gübre diğer besinler için verilir.
    // Önceki gübreler bir besini zaten tamamladıysa (filled) o besin de dozu kilitlemez; gübre kalan eksik için verilir
    // (ör. Low Tech demiri doldurduysa APT 1 potasyum için verilir). Ama tamamlanmış besin OVER_LIMIT katını aşmasın diye doz kısılır.
    const strictAll = withTarget.filter((n) => !TOLERANT.has(n) && required[n] > 0);
    const filled = strictAll.filter((n) => required[n] - (added[n] || 0) <= 1e-9);
    const strict = strictAll.filter((n) => !filled.includes(n));
    const pool = strict.length ? strict : withTarget.filter((n) => !filled.includes(n));
    const lead = userLead && p.mg[userLead] > 0 ? userLead
      : it.elle ? it.lead
      : pool.length ? pool.reduce((a, b) => (dose(b) < dose(a) ? b : a)) : it.lead;
    let weekly = 0;
    let sinir = null;
    if (it.elle) {
      weekly = it.elle; // kullanıcının girdiği haftalık doz aynen kullanılır
    } else if (lead && required[lead] != null) {
      weekly = dose(lead);
      if (!userLead && !strict.length && filled.length && weekly > 0) {
        for (const n of filled) {
          const cap = Math.max(0, (OVER_LIMIT * required[n] - (added[n] || 0)) * V / p.mg[n]);
          if (cap < weekly) { weekly = cap; sinir = n; }
        }
      }
    } else {
      warnings.push({ kod: 'hedefYok', gubre: f.ad, besin: lead || '-' });
    }
    const ppmAdded = {};
    for (const [n, mg] of Object.entries(p.mg)) {
      ppmAdded[n] = (weekly * mg) / V;
      added[n] = (added[n] || 0) + ppmAdded[n];
    }
    const days = method.takvim.hepsi || (lead === 'Fe' ? method.takvim.mikro : method.takvim.makro);
    doses.push({
      id: f.id, ad: f.ad, birim: f.tur === 'toz' ? 'g' : 'ml', ana: lead,
      haftalik: weekly, sinir, elle: !!it.elle, dozBasi: days.length ? weekly / days.length : 0, gunler: days, ppm: ppmAdded,
      dogrulandi: !!f.dogrulandi, yogunlukVarsayildi: p.densityAssumed, cu: p.mg.Cu > 0,
    });
  }

  const besinler = [...new Set([...Object.keys(targets), ...Object.keys(added)])];
  const rows = besinler.map((n) => {
    const tg = targets[n];
    const eklenen = added[n] || 0;
    const etkin = eklenen + tapContrib(n);
    const birikim = w > 0 ? (Number(tap[n]) || 0) + eklenen / w : Infinity;
    return {
      besin: n, hedef: tg?.deger ?? null, aralik: tg?.aralik ?? null, hedefDogrulandi: tg?.dogrulandi,
      gubre: eklenen, musluk: tapContrib(n), etkin, durum: tg && tg.deger > 0 ? status(etkin, tg.deger) : null, birikim,
    };
  });

  // Uyarılar
  const has = (k) => tank.canlilar?.[k];
  const cuFerts = doses.filter((d) => d.cu && d.haftalik > 0);
  if ((has('karides') || has('salyangoz')) && cuFerts.length)
    warnings.push({ kod: 'bakir', gubreler: cuFerts.map((d) => d.ad), cu: added.Cu || 0 });
  for (const r of rows) {
    if (r.durum === 'cokFazla') warnings.push({ kod: 'cokFazla', besin: r.besin });
    if (w > 0 && ACCUM_LIMIT[r.besin] && r.birikim > ACCUM_LIMIT[r.besin])
      warnings.push({ kod: 'birikim', besin: r.besin, deger: r.birikim, sinir: ACCUM_LIMIT[r.besin] });
  }
  if (w === 0) warnings.push({ kod: 'suDegisimiYok' });
  const no3 = rows.find((r) => r.besin === 'NO3');
  if ((light === 'dusuk' && methodId === 'EI') || (co2 === 'yok' && no3 && no3.gubre > 10)) warnings.push({ kod: 'yosunRiski' });
  if (co2 === 'yok' && light === 'yuksek') warnings.push({ kod: 'isikCo2Yok' });
  const caMgEksik = rows.filter((r) => (r.besin === 'Ca' || r.besin === 'Mg') && r.durum === 'eksik' && !(Number(tap[r.besin]) > 0));
  if (caMgEksik.length) warnings.push({ kod: 'muslukCaMg', besinler: caMgEksik.map((r) => r.besin).join(', ') });
  if (Number(tank.isik?.saat) > 10) warnings.push({ kod: 'isikSuresi' });
  const karanlik = chosen.filter((p) => lightGap(p, light));
  if (karanlik.length) warnings.push({ kod: 'isikYetersiz', bitkiler: karanlik.map((p) => p.ad) });
  const kirmizi = chosen.filter((p) => redFe(p, light));
  if (kirmizi.length && needs.Fe > 1) warnings.push({ kod: 'kirmiziFe', yuzde: Math.round((needs.Fe - 1) * 100), bitkiler: kirmizi.map((p) => p.ad) });
  const kok = chosen.filter((p) => p.beslenme === 'kok');
  if (kok.length) warnings.push({ kod: 'kokTableti', bitkiler: kok.map((p) => p.ad) });
  for (const d of doses) if (d.sinir) warnings.push({ kod: 'dozSinirli', gubre: d.ad, besin: d.sinir, ana: d.ana });
  const dens = doses.filter((d) => d.yogunlukVarsayildi);
  if (dens.length) warnings.push({ kod: 'yogunlukVarsayildi', gubreler: dens.map((d) => d.ad) });
  const unv = doses.filter((d) => !d.dogrulandi);
  if (unv.length) warnings.push({ kod: 'dogrulanmadi', gubreler: unv.map((d) => d.ad) });
  if (tap.GH !== undefined && tap.GH !== null && tap.GH !== '' && Number(tap.GH) < 3) warnings.push({ kod: 'ghDusuk' });
  if (tank.co2?.renk === 'sari') warnings.push({ kod: 'co2Sari' });
  if (co2 === 'basincli' && tank.co2?.renk === 'mavi') warnings.push({ kod: 'co2Mavi' });
  if (!ferts.length) warnings.push({ kod: 'gubreYok' });

  return { V, w, light, load, needs, methodId, onerilen, targets, doses, rows, warnings, suDegisimiGunu: method.takvim.suDegisimi };
}

// ---------- Gübre önerisi ----------
// Bir planın puanı: hedefi olan her besin için hedefe yakınlık (eksikte orantılı, fazlada ceza).
// shortcut: sabit üst sınır; gübre kaydına üretici dozu alanı eklenirse ona göre (ör. 3 katı) sınırlanmalı.
const MAX_ML = 60, MAX_G = 20;
const REC_WEIGHT = { NO3: 1, PO4: 1, K: 1, Fe: 1, Mg: 0.5, Ca: 0.25 };
function planScore(plan, tank) {
  let s = 0;
  for (const r of plan.rows) {
    const wgt = REC_WEIGHT[r.besin];
    if (!wgt || !(r.hedef > 0)) continue;
    const x = r.etkin / r.hedef;
    s += wgt * (x < 0.8 ? x : x <= 1.25 ? 1 : x <= 2 ? 0.4 : -0.5);
  }
  if ((tank.canlilar?.karides || tank.canlilar?.salyangoz) && plan.warnings.some((w) => w.kod === 'bakir')) s -= 1;
  if (plan.warnings.some((w) => w.kod === 'birikim')) s -= 0.5;
  return s - 0.15 * (plan.doses.length - 1); // aynı sonucu daha az ürünle veren set öne çıkar
}

// Seçili bitkiler, ışık, CO2 ve musluk suyuna göre doğrulanmış gübrelerden en iyi setleri bulur.
// Tüm tekli ve ikili setleri, sonra en iyi setlere birer ürün ekleyerek 3 ve 4 ürünlü setleri dener; her seti computePlan ile hesaplar.
// sabit: kullanıcının elindeki gübreler (tank.gubreler biçiminde {id, ana}); her sette kalır, öneri yalnızca eksikleri tamamlar.
// Sabit gübreler doğrulanmamış olsa da kullanılır ve doz üst sınırına takılmaz (şişe zaten elde).
// Öneriye yalnızca son taramada en az bir mağazada stokta olan gübreler girer. muaf: elenmeyecek id'ler
// (kullanıcının koruduğu ve kendi eklediği gübreler). Fiyat verisi hiç yüklenemediyse kimse elenmez.
export const satistakiler = (ferts, fiyat, muaf = new Set()) => (Object.keys(fiyat).length
  ? ferts.filter((f) => muaf.has(f.id) || fiyat[f.id]?.some((x) => x.stokta)) : ferts);

export function recommendFerts({ tank, methods, ferts, plants, sabit = [] }, limit = 3) {
  const gh = tank.musluk?.GH;
  const ghLow = gh != null && gh !== '' && Number(gh) < 3;
  const byId = new Map(ferts.map((f) => [f.id, f]));
  const fixed = sabit.filter((g) => byId.has(g.id));
  const fixedIds = new Set(fixed.map((g) => g.id));
  // GH yükselticiler (Ca ≥ %1) yalnızca musluk GH'si düşükse aday olur.
  const pool = ferts.filter((f) => !fixedIds.has(f.id) && f.dogrulandi && f.icerik?.length
    && (ghLow || !f.icerik.some((r) => r.besin === 'Ca' && r.birim === '%' && r.deger >= 1)));
  let held = fixed;
  const plan0 = (extra) => computePlan({ tank: { ...tank, gubreler: [...held, ...extra.map((f) => ({ id: f.id }))] },
    methods, ferts: [...fixed.map((g) => byId.get(g.id)), ...extra], plants });
  // Sabit gübrenin ana besini tek başına kullanıldığındaki gibi dondurulur; yoksa ek ürün (ör. fosfat) ana besini kaydırıp
  // elimdeki gübrenin dozunu 0'a indirebilir. Dozu yine de tek başına dozun yarısının altına düşen set elenir.
  const base = fixed.length ? plan0([]) : null;
  const baseDose = new Map((base?.doses || []).map((d) => [d.id, d.haftalik]));
  // Dozu sınırlanmış (sinir) gübrenin ana besini dondurulmaz; dondurulursa sınır atlanır.
  const baseAna = new Map((base?.doses || []).filter((d) => !d.sinir).map((d) => [d.id, d.ana]));
  held = fixed.map((g) => ({ ...g, ana: g.ana || baseAna.get(g.id) || null }));
  const tried = new Map();
  const evalSet = (set) => {
    const key = set.map((f) => f.id).sort().join('|');
    if (tried.has(key)) return tried.get(key);
    const plan = plan0(set);
    // Dozu 0 çıkan ürün sette gereksizdir; dozu gerçekçi olmayan (100 L'ye haftada 60 ml / 20 g üstü) set de önerilmez.
    const bad = (d) => (fixedIds.has(d.id)
      ? d.haftalik < 0.5 * (baseDose.get(d.id) || 0)
      : !(d.haftalik > 0) || (d.haftalik * 100) / plan.V > (d.birim === 'g' ? MAX_G : MAX_ML));
    // Hiçbir besin "fazla"/"çok fazla" olmamalı; yalnızca musluk suyunun tek başına aşırdığı besin hariç (gübreyle düzelmez).
    const high = plan.rows && plan.rows.some((r) => (r.durum === 'fazla' || r.durum === 'cokFazla') && !(r.musluk > 1.25 * r.hedef));
    const res = plan.hata || high || plan.doses.some(bad) ? null : { set, plan, puan: planScore(plan, tank) };
    tried.set(key, res);
    return res;
  };
  const ok = fixed.length ? [evalSet([])] : [];
  for (let i = 0; i < pool.length; i++) {
    ok.push(evalSet([pool[i]]));
    for (let j = i + 1; j < pool.length; j++) ok.push(evalSet([pool[i], pool[j]]));
  }
  for (const n of [3, 4]) {
    if (fixed.length + n > 4) break; // toplamda en çok 4 ürün
    const best = ok.filter((r) => r && r.set.length === n - 1).sort((a, b) => b.puan - a.puan).slice(0, 15);
    for (const p of best) for (const f of pool) if (!p.set.includes(f)) ok.push(evalSet([...p.set, f]));
  }
  const all = ok.filter(Boolean).sort((a, b) => b.puan - a.puan);
  // Çeşitlilik: seçilmiş bir setle 2 veya daha fazla ek ürünü ortak olan set atlanır.
  const out = [];
  for (const r of all) {
    if (out.length >= limit) break;
    if (!out.some((o) => o.set.filter((f) => r.set.includes(f)).length >= 2)) out.push(r);
  }
  const single = all.find((r) => r.set.length === (fixed.length ? 0 : 1));
  if (single && !out.includes(single)) out.push(single); // tek şişe (sabit varsa: hiç ek ürün) seçeneği her zaman gösterilir
  // secim: tank.gubreler'e yazılacak hâli (sabitler dondurulmuş ana besinle).
  return out.map((r) => ({ ids: [...fixed.map((g) => g.id), ...r.set.map((f) => f.id)], ekler: r.set.map((f) => f.id),
    secim: [...held, ...r.set.map((f) => ({ id: f.id, ana: null }))], puan: r.puan, plan: r.plan }));
}

// Bilinen her şişe boyu verilen haftalık dozda kaç hafta yeter; boy bilinmiyorsa 100 ml / 100 g için hesaplanır.
export function yeterSureler(boylar, haftalik, birim) {
  if (!(haftalik > 0)) return [];
  const m = [...new Set(boylar.filter((x) => x.miktar > 0 && x.birim === birim).map((x) => x.miktar))].sort((a, b) => a - b);
  return (m.length ? m : [100]).map((miktar) => ({ miktar, hafta: miktar / haftalik }));
}
