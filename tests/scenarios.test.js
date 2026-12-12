// Gerçek veri dosyalarıyla üç örnek senaryo. Beklenen değerler docs/TEST_SENARYOLARI.md'de elle hesaplandı.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { computePlan, recommendFerts } from '../js/calc.js';

const load = (f) => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url)));
const methods = load('methods.json');
const ferts = load('fertilizers.json').gubreler;
// DIY tuzlar veritabanında yok; hesap motoru testleri için ayrı dosyada.
const diy = JSON.parse(readFileSync(new URL('./fixtures/diy-tuzlar.json', import.meta.url))).gubreler;
const plants = load('plants.json').bitkiler;
const pick = (...ids) => ids.map((id) => [...ferts, ...diy].find((f) => f.id === id));
const rel = (a, b, tol = 0.005) => assert.ok(Math.abs(a - b) <= Math.abs(b) * tol + 1e-9, `${a} ≈ ${b} (±%${tol * 100})`);
const tankOf = (x) => ({ isik: {}, co2: { tip: 'yok' }, bitkiler: [], yogunluk: 'orta', musluk: {}, canlilar: {}, gubreler: [], yontem: 'otomatik', ...x });
const run = (tank, ids) => computePlan({ tank: { ...tank, gubreler: ids.map((id) => ({ id })) }, methods, ferts: pick(...ids), plants });
const dose = (p, id) => p.doses.find((d) => d.id === id);
const row = (p, b) => p.rows.find((r) => r.besin === b);
const codes = (p) => p.warnings.map((w) => w.kod);

test('Senaryo 1: 60 L low-tech, Seachem Flourish, karidesli', () => {
  const p = run(tankOf({ brut: 60, suDegisimi: 30, isik: { seviye: 'dusuk', saat: 7 }, bitkiler: ['anubias', 'crypto-wendtii', 'microsorum'], yogunluk: 'az', musluk: { NO3: 10, GH: 8 }, canlilar: { karides: true } }), ['seachem-flourish']);
  assert.equal(p.methodId, 'LOWTECH');
  assert.equal(p.V, 48);
  assert.equal(p.load, 0);
  const d = dose(p, 'seachem-flourish');
  assert.equal(d.ana, 'Fe');
  rel(d.haftalik, 0.75);
  assert.deepEqual(d.gunler, [6]);
  rel(row(p, 'Fe').gubre, 0.05);
  rel(row(p, 'K').gubre, 0.04799);
  rel(row(p, 'NO3').gubre, 0.75 * 0.7 * 4.427 / 48); // Flourish N %0,07
  rel(row(p, 'NO3').musluk, 3);
  assert.equal(row(p, 'NO3').durum, 'fazla'); // musluk 3 ppm > hedef 2 ppm
  assert.equal(row(p, 'PO4').durum, 'eksik');
  assert.equal(row(p, 'Fe').durum, 'uygun');
  for (const k of ['bakir', 'kokTableti', 'yogunlukVarsayildi']) assert.ok(codes(p).includes(k), k);
  assert.ok(!codes(p).includes('dogrulanmadi')); // Flourish üretici etiketiyle doğrulandı
});

test('Senaryo 2: 120 L likit karbon, Lean, KNO3 + KH2PO4 + CSM+B', () => {
  const p = run(tankOf({ brut: 120, net: 100, suDegisimi: 40, isik: { seviye: 'orta', saat: 7 }, co2: { tip: 'likit' }, bitkiler: ['rotala-rot', 'hygrophila-poly', 'echinodorus'], yogunluk: 'orta', musluk: { NO3: 5, PO4: 0, K: 2 } }), ['diy-kno3', 'diy-kh2po4', 'diy-csmb']);
  assert.equal(p.methodId, 'LEAN');
  rel(p.load, 2 / 3);
  rel(p.targets.NO3.deger, 8.3333);
  rel(dose(p, 'diy-kh2po4').haftalik, 0.11941);
  rel(dose(p, 'diy-kno3').haftalik, 1.03267);
  rel(dose(p, 'diy-kno3').dozBasi, 0.34422);
  rel(dose(p, 'diy-csmb').haftalik, 0.12762);
  rel(row(p, 'K').gubre, 4.3364);
  assert.equal(row(p, 'K').durum, 'eksik'); // K2SO4 seçilmedi
  assert.equal(row(p, 'NO3').durum, 'uygun');
  assert.equal(row(p, 'PO4').durum, 'uygun');
  assert.equal(row(p, 'Mg').durum, 'eksik');
  assert.ok(codes(p).includes('kokTableti'));
  assert.ok(!codes(p).includes('bakir'));
  assert.ok(!codes(p).includes('yosunRiski'));
});

test('Senaryo 3: 288 L basınçlı CO2, EI, 5 DIY tuz, karidesli', () => {
  const p = run(tankOf({ brut: 288, suDegisimi: 50, isik: { seviye: 'yuksek', saat: 8 }, co2: { tip: 'basincli', renk: 'yesil' }, yogunluk: 'sik', canlilar: { karides: true } }), ['diy-kno3', 'diy-kh2po4', 'diy-k2so4', 'diy-mgso4', 'diy-csmb']);
  assert.equal(p.methodId, 'EI');
  rel(p.V, 230.4);
  assert.equal(p.load, 0.75);
  rel(dose(p, 'diy-kh2po4').haftalik, 1.73320);
  rel(dose(p, 'diy-kno3').haftalik, 10.33100);
  rel(dose(p, 'diy-csmb').haftalik, 1.85237);
  rel(dose(p, 'diy-mgso4').haftalik, 28.94591); // CSM+B Mg %1,4 katkısı düşülür
  rel(dose(p, 'diy-k2so4').haftalik, 4.10667);
  assert.deepEqual(dose(p, 'diy-csmb').gunler, [1, 3, 5]);
  assert.deepEqual(dose(p, 'diy-kno3').gunler, [0, 2, 4]);
  for (const b of ['NO3', 'PO4', 'K', 'Fe', 'Mg']) assert.equal(row(p, b).durum, 'uygun', b);
  assert.equal(row(p, 'Ca').durum, 'eksik');
  rel(row(p, 'NO3').birikim, 55);
  rel(row(p, 'Cu').gubre, 0.0072358);
  assert.ok(codes(p).includes('bakir'));
  assert.ok(!codes(p).includes('birikim'));
});

test('Gübre önerisi: yalnızca doğrulanmış gübreler, dozu 0 olan ürün yok, en iyi set hedeflerin çoğunu karşılar', () => {
  const tank = tankOf({ brut: 120, net: 100, suDegisimi: 40, isik: { seviye: 'orta', saat: 7 }, co2: { tip: 'likit' }, bitkiler: ['rotala-rot', 'hygrophila-poly'], musluk: { NO3: 5, GH: 8 } });
  const recs = recommendFerts({ tank, methods, ferts, plants });
  assert.ok(recs.length >= 2);
  for (const r of recs) {
    for (const id of r.ids) assert.ok(ferts.find((f) => f.id === id).dogrulandi, id);
    for (const d of r.plan.doses) assert.ok(d.haftalik > 0, d.id);
  }
  const best = recs[0].plan.rows.filter((x) => ['NO3', 'PO4', 'K', 'Fe'].includes(x.besin));
  assert.ok(best.every((x) => x.durum === 'uygun'), JSON.stringify(best.map((x) => x.besin + ':' + x.durum)));
  assert.ok(recs.some((r) => r.ids.length === 1), 'tek ürünlü seçenek gösterilir');
  // GH normalken GH yükseltici (Ca ≥ %1) önerilmez
  assert.ok(!recs.some((r) => r.ids.some((id) => ['seachem-equilibrium', 'creaqua-gh-plus'].includes(id))));
});

test('Gübre önerisi: musluk GH boşken GH yükseltici yok, gerçekçi olmayan doz yok', () => {
  const tank = tankOf({ brut: 288, isik: { seviye: 'yuksek', saat: 8 }, bitkiler: ['rotala-rot'], musluk: { GH: null }, suDegisimi: 30 });
  const recs = recommendFerts({ tank, methods, ferts, plants });
  for (const r of recs) {
    assert.ok(!r.ids.some((id) => ['seachem-equilibrium', 'creaqua-gh-plus'].includes(id)), r.ids.join());
    for (const d of r.plan.doses) assert.ok((d.haftalik * 100) / r.plan.V <= (d.birim === 'g' ? 20 : 60), d.id + ' ' + d.haftalik);
  }
});

test('Gübre önerisi: elimdeki gübre korunur, öneri yalnızca eksikleri tamamlar', () => {
  const tank = tankOf({ brut: 120, net: 100, suDegisimi: 40, isik: { seviye: 'orta', saat: 7 }, co2: { tip: 'likit' }, bitkiler: ['rotala-rot', 'hygrophila-poly'], musluk: { NO3: 5, GH: 8 } });
  const sabit = [{ id: 'seachem-flourish', ana: null }];
  const recs = recommendFerts({ tank, methods, ferts, plants, sabit });
  assert.ok(recs.length >= 2);
  const base = recs.find((r) => !r.ekler.length);
  assert.ok(base, 'ek ürünsüz (yalnız elimdeki) seçenek gösterilir');
  for (const r of recs) {
    assert.equal(r.ids[0], 'seachem-flourish');
    assert.ok(!r.ekler.includes('seachem-flourish'));
    assert.ok(r.plan.doses.find((d) => d.id === 'seachem-flourish').haftalik > 0, 'elimdeki gübre boşa kalmaz');
    for (const id of r.ekler) assert.ok(ferts.find((f) => f.id === id).dogrulandi, id);
  }
  assert.ok(recs[0].ekler.length > 0 && recs[0].puan > base.puan, 'en iyi seçenek eksikleri tamamlar');
  const best = recs[0].plan.rows.filter((x) => ['NO3', 'PO4', 'K', 'Fe'].includes(x.besin));
  assert.ok(best.every((x) => x.durum === 'uygun'), JSON.stringify(best.map((x) => x.besin + ':' + x.durum)));
});

test('Low Tech + APT 1: Low Tech demiri doldurunca APT 1 potasyum için verilir, Fe uygun kalır', () => {
  const p = run(tankOf({ brut: 288, suDegisimi: 30, isik: { seviye: 'yuksek', saat: 8 }, bitkiler: ['rotala-rot', 'anubias'] }), ['creaqua-low-tech', '2hr-apt-zero']);
  const apt = dose(p, '2hr-apt-zero');
  assert.ok(apt.haftalik > 0, 'APT 1 dozu 0 olmamalı');
  assert.equal(apt.ana, 'K');
  const fe = row(p, 'Fe');
  assert.ok(fe.durum === 'uygun', fe.durum);
  if (apt.sinir) assert.ok(codes(p).includes('dozSinirli'));
  const recs = recommendFerts({ tank: tankOf({ brut: 288, suDegisimi: 30, isik: { seviye: 'yuksek', saat: 8 }, bitkiler: ['rotala-rot', 'anubias'] }), methods, ferts, plants, sabit: [{ id: 'creaqua-low-tech' }, { id: '2hr-apt-zero' }] });
  for (const r of recs) assert.ok(r.plan.doses.find((d) => d.id === '2hr-apt-zero').haftalik > 0, r.ids.join());
});

test('Gübre önerisi: hiçbir seçenekte fazla veya çok fazla besin yok', () => {
  const t0 = tankOf({ brut: 288, suDegisimi: 30, isik: { seviye: 'yuksek', saat: 8 }, bitkiler: ['rotala-rot', 'anubias', 'ludwigia'] });
  for (const sabit of [[], [{ id: 'creaqua-low-tech' }, { id: '2hr-apt-zero' }], [{ id: 'seachem-flourish' }]]) {
    for (const r of recommendFerts({ tank: t0, methods, ferts, plants, sabit })) {
      const high = r.plan.rows.filter((x) => x.durum === 'fazla' || x.durum === 'cokFazla');
      assert.equal(high.length, 0, r.ids.join() + ' ' + high.map((x) => x.besin).join());
    }
  }
});
