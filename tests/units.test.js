import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LABEL_FORMS, SALT_FRACTIONS, toInternal, mgPerUnit, fertProfile, ppm } from '../js/units.js';

const near = (a, b, tol = 0.001) => assert.ok(Math.abs(a - b) <= tol, `${a} ≈ ${b} (±${tol})`);

// Beklenen çarpanlar elle hesaplandı (docs/HESAP_MODELI.md 2.2).
test('N -> NO3 çarpanı 4.427', () => near(LABEL_FORMS.N[1], 4.427));
test('P -> PO4 çarpanı 3.066', () => near(LABEL_FORMS.P[1], 3.066));
test('P2O5 -> PO4 çarpanı 1.338', () => near(LABEL_FORMS.P2O5[1], 1.338));
test('K2O -> K çarpanı 0.830', () => near(LABEL_FORMS.K2O[1], 0.830));
test('MgO -> Mg çarpanı 0.603', () => near(LABEL_FORMS.MgO[1], 0.603));
test('CaO -> Ca çarpanı 0.715', () => near(LABEL_FORMS.CaO[1], 0.715));
test('aynı biçimler çarpan 1', () => {
  for (const f of ['NO3', 'PO4', 'K', 'Fe', 'Mg', 'Ca', 'Cu']) assert.deepEqual(LABEL_FORMS[f], [f, 1]);
});

test('toInternal: 10 mg N = 44.27 mg NO3', () => {
  const r = toInternal('N', 10);
  assert.equal(r.besin, 'NO3');
  near(r.deger, 44.27, 0.01);
});
test('toInternal: bilinmeyen biçim hata verir', () => assert.throws(() => toInternal('XYZ', 1)));

test('mgPerUnit: toz %50 -> 500 mg/g', () => assert.equal(mgPerUnit(50, '%', 'toz'), 500));
test('mgPerUnit: sıvı %1, yoğunluk yok -> 10 mg/ml (1.0 varsayılır)', () => assert.equal(mgPerUnit(1, '%', 'sivi', null), 10));
test('mgPerUnit: sıvı %1, yoğunluk 1.2 -> 12 mg/ml', () => near(mgPerUnit(1, '%', 'sivi', 1.2), 12));
test('mgPerUnit: g/L = mg/ml', () => assert.equal(mgPerUnit(7, 'g/L', 'sivi'), 7));
test('mgPerUnit: 500 mg/L -> 0.5 mg/ml', () => assert.equal(mgPerUnit(500, 'mg/L', 'sivi'), 0.5));
test('mgPerUnit: bilinmeyen birim hata verir', () => assert.throws(() => mgPerUnit(1, 'oz', 'sivi')));
test('ppm: 50 mg / 100 L = 0.5', () => assert.equal(ppm(50, 100), 0.5));

test('fertProfile: K2O etiketli sıvı K\'ya çevrilir ve yoğunluk varsayımı işaretlenir', () => {
  const p = fertProfile({ tur: 'sivi', yogunluk: null, icerik: [{ besin: 'K2O', deger: 1, birim: '%' }] });
  near(p.mg.K, 8.30, 0.01);
  assert.equal(p.densityAssumed, true);
});
test('fertProfile: N ve NO3 aynı gübrede toplanır', () => {
  const p = fertProfile({ tur: 'sivi', yogunluk: 1, icerik: [{ besin: 'N', deger: 1, birim: 'mg/ml' }, { besin: 'NO3', deger: 2, birim: 'mg/ml' }] });
  near(p.mg.NO3, 6.427, 0.001);
  assert.equal(p.densityAssumed, false);
});

// Veritabanındaki DIY tuz yüzdeleri kimyasal formülle tutarlı mı?
const db = JSON.parse(readFileSync(new URL('../data/fertilizers.json', import.meta.url)));
const diyDb = JSON.parse(readFileSync(new URL('./fixtures/diy-tuzlar.json', import.meta.url)));
const byId = Object.fromEntries(diyDb.gubreler.map((g) => [g.id, g]));
const pct = (id, b) => byId[id].icerik.find((r) => r.besin === b).deger;
const salts = { 'diy-kno3': 'KNO3', 'diy-kh2po4': 'KH2PO4', 'diy-k2so4': 'K2SO4', 'diy-mgso4': 'MgSO4_7H2O', 'diy-caso4': 'CaSO4_2H2O' };
for (const [id, salt] of Object.entries(salts)) {
  test(`veritabanı ${id} yüzdeleri formülle tutarlı`, () => {
    for (const [b, frac] of Object.entries(SALT_FRACTIONS[salt])) near(pct(id, b), frac * 100, 0.01);
  });
}

test('veritabanı kayıtları şemaya uyar', () => {
  for (const g of db.gubreler) {
    assert.ok(g.id && g.ad && ['sivi', 'toz'].includes(g.tur), g.id);
    assert.equal(typeof g.dogrulandi, 'boolean', g.id);
    assert.ok('kaynak' in g && 'dogrulama_tarihi' in g, g.id);
    for (const r of g.icerik) assert.ok(LABEL_FORMS[r.besin] && ['%', 'mg/ml', 'g/L', 'mg/L'].includes(r.birim), g.id);
  }
});
