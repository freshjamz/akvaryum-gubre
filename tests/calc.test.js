import { test } from 'node:test';
import assert from 'node:assert/strict';
import { netVolume, lightLevel, suggestMethod, plantLoad, plantNeeds, targetsFor, defaultLead, status, computePlan, migrateSelections, satistakiler, yeterSureler, lightFactor } from '../js/calc.js';

test('migrateSelections: kaldırılan DIY tuz seçimden düşer, kullanıcının kendi kaydı kalır', () => {
  const tanklar = [{ gubreler: [{ id: 'diy-kno3' }, { id: 'diy-csmb' }, { id: 'x' }] }];
  assert.equal(migrateSelections(tanklar, [{ id: 'x' }, { id: 'diy-csmb' }]), true);
  assert.deepEqual(tanklar[0].gubreler.map((g) => g.id), ['diy-csmb', 'x']);
});

test('migrateSelections: katalog id\'si eşleşen kayda taşınır, ana besin korunur, tekrar olmaz', () => {
  const ferts = [{ id: 'creaqua-low-tech', eslesme: ['creaqua-low-tech'] }, { id: 'x' }];
  const tanklar = [{ gubreler: [{ id: 'm-creaqua-low-tech', ana: 'Fe' }, { id: 'x' }, { id: 'creaqua-low-tech', ana: null }] }];
  assert.equal(migrateSelections(tanklar, ferts), true);
  assert.deepEqual(tanklar[0].gubreler, [{ id: 'creaqua-low-tech', ana: 'Fe' }, { id: 'x' }]);
  assert.equal(migrateSelections(tanklar, ferts), false);
});
test('migrateSelections: hâlâ var olan katalog kaydına dokunmaz', () => {
  const tanklar = [{ gubreler: [{ id: 'm-a' }] }];
  assert.equal(migrateSelections(tanklar, [{ id: 'm-a' }, { id: 'b', eslesme: ['a'] }]), false);
  assert.equal(tanklar[0].gubreler[0].id, 'm-a');
});

const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} ≈ ${b}`);

test('netVolume: net girilmişse o kullanılır', () => assert.equal(netVolume({ brut: 100, net: 90 }), 90));
test('netVolume: net yoksa brüt × %80', () => assert.equal(netVolume({ brut: 100 }), 80));
test('netVolume: oran değiştirilebilir (%85)', () => assert.equal(netVolume({ brut: 100, netYuzde: 85 }), 85));

test('lightLevel: PAR seviyeden önceliklidir', () => {
  assert.equal(lightLevel({ seviye: 'yuksek', par: 20 }), 'dusuk');
  assert.equal(lightLevel({ par: 30 }), 'orta');
  assert.equal(lightLevel({ par: 60 }), 'orta');
  assert.equal(lightLevel({ par: 61 }), 'yuksek');
  assert.equal(lightLevel({ seviye: 'dusuk' }), 'dusuk');
});

test('suggestMethod tablosu (HESAP_MODELI 4.5)', () => {
  assert.equal(suggestMethod('yok', 'dusuk'), 'LOWTECH');
  assert.equal(suggestMethod('yok', 'yuksek'), 'LOWTECH');
  assert.equal(suggestMethod('likit', 'orta'), 'LEAN');
  assert.equal(suggestMethod('likit', 'yuksek'), 'PPS');
  assert.equal(suggestMethod('basincli', 'dusuk'), 'PPS');
  assert.equal(suggestMethod('basincli', 'orta'), 'EI');
});

test('plantLoad: yoğunluk ve büyüme ortalaması', () => {
  assert.equal(plantLoad('az', [{ buyume: 'yavas' }]), 0);
  assert.equal(plantLoad('sik', [{ buyume: 'hizli' }]), 1);
  assert.equal(plantLoad('orta', []), 0.5);
  near(plantLoad('orta', [{ buyume: 'hizli' }, { buyume: 'orta' }]), 0.625);
});

test('plantLoad: bitkinin istediğinden az ışık büyüme puanını basamak başına 0.5 düşürür', () => {
  assert.equal(plantLoad('az', [{ buyume: 'hizli', isik: 'yuksek' }], 'yuksek'), 0.5);
  assert.equal(plantLoad('az', [{ buyume: 'hizli', isik: 'yuksek' }], 'orta'), 0.25);
  assert.equal(plantLoad('az', [{ buyume: 'hizli', isik: 'yuksek' }], 'dusuk'), 0);
  assert.equal(plantLoad('az', [{ buyume: 'yavas', isik: 'dusuk' }], 'yuksek'), 0);
});

test('plantNeeds: kırmızı bitki ışığı yeterse Fe artar; düşük ışık kırmızısı ve ihtiyac alanı', () => {
  const red = { kirmizi: true, isik: 'yuksek' };
  assert.deepEqual(plantNeeds([red, { isik: 'orta' }], 'yuksek'), { Fe: 1.25 });
  assert.deepEqual(plantNeeds([red], 'orta'), {}); // ışık yetmiyor
  assert.deepEqual(plantNeeds([{ kirmizi: true, isik: 'dusuk' }], 'yuksek'), {}); // genetik kırmızı
  assert.deepEqual(plantNeeds([{ ...red, ihtiyac: { Fe: 2, K: 1.2 } }], 'yuksek'), { Fe: 2, K: 1.2 });
});

test('targetsFor: hedef = alt + yük × (üst − alt)', () => {
  const m = { hedef: { NO3: { aralik: [20, 30], dogrulandi: true } } };
  assert.equal(targetsFor(m, 'orta', 0.5).NO3.deger, 25);
  const pps = { hedefIsik: { dusuk: { NO3: { aralik: [2, 4] } }, yuksek: { NO3: { aralik: [10, 20] } } } };
  assert.equal(targetsFor(pps, 'yuksek', 0).NO3.deger, 10);
});

test('defaultLead sırası', () => {
  assert.equal(defaultLead({ PO4: 1, K: 1 }), 'PO4');
  assert.equal(defaultLead({ NO3: 1, K: 1 }), 'NO3');
  assert.equal(defaultLead({ K: 1 }), 'K');
  assert.equal(defaultLead({ NO3: 1, PO4: 1, K: 1, Fe: 1 }), 'NO3'); // hepsi bir arada
  assert.equal(defaultLead({ Cu: 1 }), null);
});

test('status sınırları', () => {
  assert.equal(status(7.9, 10), 'eksik');
  assert.equal(status(8, 10), 'uygun');
  assert.equal(status(12.5, 10), 'uygun');
  assert.equal(status(12.6, 10), 'fazla');
  assert.equal(status(20, 10), 'fazla');
  assert.equal(status(20.1, 10), 'cokFazla');
});

// Küçük, elle hesaplanabilir yöntem ve gübreler
const M = {
  T: { takvim: { hepsi: [0, 3], suDegisimi: 6 }, hedef: { NO3: { aralik: [10, 10] }, K: { aralik: [10, 10] } } },
};
const NO3FERT = { id: 'a', ad: 'A', tur: 'sivi', yogunluk: 1, dogrulandi: true, icerik: [{ besin: 'NO3', deger: 10, birim: 'mg/ml' }] };
const base = (x = {}) => ({ brut: 100, net: 100, suDegisimi: 50, isik: { seviye: 'orta' }, co2: { tip: 'basincli' }, bitkiler: [], yogunluk: 'orta', musluk: {}, canlilar: {}, gubreler: [{ id: 'a' }], yontem: 'T', ...x });
const plan = (tank, ferts = [NO3FERT]) => computePlan({ tank, methods: M, ferts, plants: [] });

test('doz formülü: 10 ppm × 100 L / 10 mg/ml = 100 ml/hafta, 2 doz', () => {
  const p = plan(base());
  assert.equal(p.doses[0].haftalik, 100);
  assert.equal(p.doses[0].dozBasi, 50);
  assert.deepEqual(p.doses[0].gunler, [0, 3]);
});

test('elle doz: girilen haftalık doz aynen kullanılır, diğer gübre kalan eksiği tamamlar', () => {
  const B = { id: 'b', ad: 'B', tur: 'sivi', yogunluk: 1, dogrulandi: true, icerik: [{ besin: 'NO3', deger: 10, birim: 'mg/ml' }] };
  // B listede önce gelse de elle dozlu A önce eklenir: A 40 ml -> 4 ppm, B kalan 6 ppm -> 60 ml.
  const p = plan(base({ gubreler: [{ id: 'b' }, { id: 'a', doz: 40 }] }), [B, NO3FERT]);
  const a = p.doses.find((d) => d.id === 'a');
  const b = p.doses.find((d) => d.id === 'b');
  assert.equal(a.haftalik, 40);
  assert.equal(a.elle, true);
  assert.equal(a.dozBasi, 20);
  near(b.haftalik, 60);
  assert.equal(b.elle, false);
});

test('birikim: Tom Barr örneği — haftada 10 ppm, %50 değişim -> 20 ppm', () => {
  assert.equal(plan(base()).rows.find((r) => r.besin === 'NO3').birikim, 20);
});

test('musluk katkısı hedeften düşülür: 0.5 × 8 = 4 ppm -> gereken 6 ppm', () => {
  const p = plan(base({ musluk: { NO3: 8 } }));
  near(p.doses[0].haftalik, 60);
  const r = p.rows.find((x) => x.besin === 'NO3');
  near(r.musluk, 4);
  near(r.etkin, 10);
  near(r.birikim, 8 + 6 / 0.5);
});

test('musluk hedeften yüksekse doz 0 olur', () => {
  assert.equal(plan(base({ musluk: { NO3: 40 } })).doses[0].haftalik, 0);
});

test('hacim yoksa hata döner', () => {
  assert.equal(plan(base({ brut: 0, net: null })).hata, 'hacimYok');
});

test('su değişimi 0 ise birikim sonsuz ve uyarı', () => {
  const p = plan(base({ suDegisimi: 0 }));
  assert.equal(p.rows[0].birikim, Infinity);
  assert.ok(p.warnings.some((w) => w.kod === 'suDegisimiYok'));
});

test('kullanıcının seçtiği ana besin kullanılır', () => {
  const f = { ...NO3FERT, icerik: [{ besin: 'NO3', deger: 10, birim: 'mg/ml' }, { besin: 'K', deger: 5, birim: 'mg/ml' }] };
  const p = plan(base({ gubreler: [{ id: 'a', ana: 'K' }] }), [f]);
  assert.equal(p.doses[0].ana, 'K');
  assert.equal(p.doses[0].haftalik, 200);
});

test('ana besinin hedefi yoksa doz 0 ve uyarı', () => {
  const f = { ...NO3FERT, icerik: [{ besin: 'Ca', deger: 10, birim: 'mg/ml' }] };
  const p = plan(base(), [f]);
  assert.equal(p.doses[0].haftalik, 0);
  assert.ok(p.warnings.some((w) => w.kod === 'hedefYok'));
});

test('içeriği boş gübre hesaba katılmaz ve uyarı verir', () => {
  const p = plan(base(), [{ id: 'b', ad: 'B', tur: 'sivi', icerik: [] }]);
  assert.equal(p.doses.length, 0);
  assert.ok(p.warnings.some((w) => w.kod === 'icerikYok'));
});

test('ikinci gübre birincinin verdiğini hesaba katar', () => {
  const kno3like = { id: 'x', ad: 'X', tur: 'sivi', yogunluk: 1, dogrulandi: true, icerik: [{ besin: 'NO3', deger: 10, birim: 'mg/ml' }, { besin: 'K', deger: 5, birim: 'mg/ml' }] };
  const konly = { id: 'k', ad: 'K', tur: 'sivi', yogunluk: 1, dogrulandi: true, icerik: [{ besin: 'K', deger: 10, birim: 'mg/ml' }] };
  const p = plan(base({ gubreler: [{ id: 'k' }, { id: 'x' }] }), [konly, kno3like]);
  // X önce (NO3): 100 ml -> K 5 ppm. K: kalan 5 ppm -> 50 ml.
  assert.equal(p.doses[0].id, 'x');
  assert.equal(p.doses[1].haftalik, 50);
});

test('çok besinli gübre: varsayılan doz hiçbir besini hedefin üstüne çıkarmaz (Creaqua Low Tech durumu)', () => {
  const m = { T: { takvim: { hepsi: [6], suDegisimi: 6 }, hedef: { NO3: { aralik: [4, 4] }, Fe: { aralik: [0.1, 0.1] } } } };
  // 1 ml: 7 mg NO3, 2 mg Fe. NO3'e göre 57 ml -> Fe 1.14 ppm (11 kat). Fe'ye göre 5 ml -> NO3 0.35 ppm.
  const f = { id: 'a', ad: 'A', tur: 'sivi', yogunluk: 1, dogrulandi: true, icerik: [{ besin: 'NO3', deger: 7, birim: 'mg/ml' }, { besin: 'Fe', deger: 2, birim: 'mg/ml' }] };
  const p = computePlan({ tank: base(), methods: m, ferts: [f], plants: [] });
  assert.equal(p.doses[0].ana, 'Fe');
  near(p.doses[0].haftalik, 5);
  for (const r of p.rows) assert.ok(r.gubre <= (r.hedef ?? Infinity) + 1e-9, r.besin);
  // Kullanıcı NO3 seçerse ona uyulur
  const p2 = computePlan({ tank: base({ gubreler: [{ id: 'a', ana: 'NO3' }] }), methods: m, ferts: [f], plants: [] });
  near(p2.doses[0].haftalik, 4 * 100 / 7);
});

test('K sınırlamaz: musluk suyunda K yüksek olsa da KNO3 NO3 hedefine göre dozlanır', () => {
  const m = { T: { takvim: { hepsi: [6], suDegisimi: 6 }, hedef: { NO3: { aralik: [4, 4] }, K: { aralik: [5, 5] } } } };
  const f = { id: 'a', ad: 'A', tur: 'sivi', yogunluk: 1, dogrulandi: true, icerik: [{ besin: 'NO3', deger: 6, birim: 'mg/ml' }, { besin: 'K', deger: 4, birim: 'mg/ml' }] };
  const p = computePlan({ tank: base({ musluk: { K: 100 } }), methods: m, ferts: [f], plants: [] });
  assert.equal(p.doses[0].ana, 'NO3');
  near(p.rows.find((r) => r.besin === 'NO3').gubre, 4);
});

test('yüksek ışık + CO2 yok uyarısı; Ca/Mg musluk değeri yoksa uyarı', () => {
  const m = { T: { takvim: { hepsi: [6], suDegisimi: 6 }, hedef: { NO3: { aralik: [4, 4] }, Mg: { aralik: [1, 1] } } } };
  const p = computePlan({ tank: base({ co2: { tip: 'yok' }, isik: { seviye: 'yuksek' } }), methods: m, ferts: [NO3FERT], plants: [] });
  assert.ok(p.warnings.some((w) => w.kod === 'isikCo2Yok'));
  assert.ok(p.warnings.some((w) => w.kod === 'muslukCaMg' && w.besinler === 'Mg'));
  const p2 = computePlan({ tank: base({ musluk: { Mg: 10 } }), methods: m, ferts: [NO3FERT], plants: [] });
  assert.ok(!p2.warnings.some((w) => w.kod === 'muslukCaMg' || w.kod === 'isikCo2Yok'));
});

test('bakır uyarısı yalnızca karides/salyangoz varsa', () => {
  const cu = { ...NO3FERT, icerik: [{ besin: 'NO3', deger: 10, birim: 'mg/ml' }, { besin: 'Cu', deger: 0.01, birim: 'mg/ml' }] };
  assert.ok(!plan(base(), [cu]).warnings.some((w) => w.kod === 'bakir'));
  const p = plan(base({ canlilar: { karides: true } }), [cu]);
  const w = p.warnings.find((x) => x.kod === 'bakir');
  near(w.cu, 0.01); // 100 ml × 0.01 mg / 100 L
});

test('çok fazla uyarısı (hedefin 2 katından fazla)', () => {
  const p = plan(base({ musluk: { NO3: 50 } }));
  assert.ok(p.warnings.some((w) => w.kod === 'cokFazla' && w.besin === 'NO3'));
});

test('yosun riski: CO2 yokken gübreden haftalık NO3 > 10', () => {
  const m = { T: { ...M.T, hedef: { NO3: { aralik: [12, 12] } } } };
  const p = computePlan({ tank: base({ co2: { tip: 'yok' } }), methods: m, ferts: [NO3FERT], plants: [] });
  assert.ok(p.warnings.some((w) => w.kod === 'yosunRiski'));
});

test('kök tableti uyarısı kökten beslenen bitki seçilince', () => {
  const plants = [{ id: 'c', ad: 'Crypto', buyume: 'yavas', beslenme: 'kok' }];
  const p = computePlan({ tank: base({ bitkiler: ['c'] }), methods: M, ferts: [NO3FERT], plants });
  assert.deepEqual(p.warnings.find((w) => w.kod === 'kokTableti').bitkiler, ['Crypto']);
});

test('computePlan: kırmızı bitki Fe hedefini artırır, ışık yetmezse artırmaz ve uyarır', () => {
  const M2 = { T: { ...M.T, hedef: { NO3: { aralik: [10, 10] }, Fe: { aralik: [0.1, 0.1] } } } };
  const plants2 = [{ id: 'r', ad: 'Kırmızı', buyume: 'orta', isik: 'orta', beslenme: 'su', kirmizi: true }];
  const run2 = (x) => computePlan({ tank: base({ bitkiler: ['r'], ...x }), methods: M2, ferts: [NO3FERT], plants: plants2 });
  const p = run2({});
  near(p.targets.Fe.deger, 0.15);
  assert.ok(p.warnings.some((w) => w.kod === 'kirmiziFe' && w.yuzde === 50));
  const q = run2({ isik: { seviye: 'dusuk' } });
  near(q.targets.Fe.deger, 0.1);
  assert.ok(q.warnings.some((w) => w.kod === 'isikYetersiz') && !q.warnings.some((w) => w.kod === 'kirmiziFe'));
});

test('satistakiler: stoksuz ve satılmayan gübre elenir; muaf olan ve veri yokken hepsi kalır', () => {
  const f = ['var', 'stoksuz', 'satilmiyor'].map((id) => ({ id }));
  const fiyat = { var: [{ stokta: false }, { stokta: true }], stoksuz: [{ stokta: false }] };
  assert.deepEqual(satistakiler(f, fiyat).map((x) => x.id), ['var']);
  assert.deepEqual(satistakiler(f, fiyat, new Set(['satilmiyor'])).map((x) => x.id), ['var', 'satilmiyor']);
  assert.equal(satistakiler(f, {}).length, 3);
});

test('yeterSureler: her boy bir kez, küçükten büyüğe; boy bilinmiyorsa 100; doz yoksa boş', () => {
  const b = [{ miktar: 500, birim: 'ml' }, { miktar: 250, birim: 'ml' }, { miktar: 500, birim: 'ml' }, { miktar: 50, birim: 'g' }, { fiyat: 1 }];
  assert.deepEqual(yeterSureler(b, 25, 'ml'), [{ miktar: 250, hafta: 10 }, { miktar: 500, hafta: 20 }]);
  assert.deepEqual(yeterSureler([], 25, 'g'), [{ miktar: 100, hafta: 4 }]);
  assert.deepEqual(yeterSureler(b, 0, 'ml'), []);
});

test('lightFactor: orta ışık 8 saat = 1; şiddet ve süreyle değişir; boş süre 8 saat; PPS yalnızca süreye bakar', () => {
  assert.equal(lightFactor({ seviye: 'orta', saat: 8 }), 1);
  assert.equal(lightFactor({ seviye: 'orta' }), 1);
  assert.equal(lightFactor({ seviye: 'orta', saat: 4 }), 0.5);
  assert.equal(lightFactor({ par: 90, seviye: 'dusuk', saat: 8 }), 2);
  assert.ok(lightFactor({ seviye: 'dusuk', saat: 8 }) < 0.5);
  assert.equal(lightFactor({ seviye: 'yuksek', saat: 4 }, { hedefIsik: {} }), 0.5);
});

test('computePlan: ışık şiddeti veya süresi düşünce bütün hedefler düşer, aralığın dışına çıkmaz', () => {
  const r = { aralik: [10, 20], dogrulandi: true };
  const methods = { LEAN: { takvim: { hepsi: [0], suDegisimi: 6 }, hedef: { NO3: r, K: r } } };
  const hedef = (isik) => computePlan({ tank: { net: 100, yontem: 'LEAN', yogunluk: 'orta', isik }, methods, ferts: [], plants: [] }).targets;
  const taban = hedef({ seviye: 'orta', saat: 8 });
  for (const isik of [{ seviye: 'orta', saat: 5 }, { seviye: 'dusuk', saat: 8 }, { par: 35, saat: 8 }])
    for (const n of ['NO3', 'K']) assert.ok(hedef(isik)[n].deger < taban[n].deger && hedef(isik)[n].deger >= 10);
  assert.equal(hedef({ seviye: 'yuksek', saat: 24 }).NO3.deger, 20);
});
