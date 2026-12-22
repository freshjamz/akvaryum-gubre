import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { bitkiAdi, gubreAdi, kirmiziMi, boyOf, fiyatOf } from '../scripts/katalog.mjs';

test('boyOf: adresteki şişe boyu', () => {
  assert.deepEqual(boyOf('creaqua-plant-nutrient-grow-low-tech-bitki-gubresi-1-lt'), { miktar: 1000, birim: 'ml' });
  assert.deepEqual(boyOf('sera-florena-250ml-sivi-bitki-gubresi'), { miktar: 250, birim: 'ml' });
  assert.deepEqual(boyOf('masterline-gh-plus-1000gr'), { miktar: 1000, birim: 'g' });
  assert.deepEqual(boyOf('masterline-gh-plus-250-g'), { miktar: 250, birim: 'g' });
  assert.equal(boyOf('seachem-plant-pack-enhancer--npk-'), null);
});

test('fiyatOf: Atakan schema.org Offer ve Akvared fiyat kutusu', () => {
  const at = '{"@type":"Offer","url":"x","priceCurrency":"TRY","price":"156.21","priceValidUntil":"","itemCondition":"y","availability":"https://schema.org/OutOfStock"}';
  assert.deepEqual(fiyatOf(at, 'Atakan Petshop'), { fiyat: 156.21, stokta: false });
  const ak = '<div class="product-price-old">\n                1.082,50 TL\n</div>';
  assert.deepEqual(fiyatOf(ak, 'Akvared'), { fiyat: 1082.5, stokta: true });
  const yeni = '<div class="product-price-old">\n ₺200,00\n</div><div class="product-price-new">\n ₺154,40\n</div>';
  assert.deepEqual(fiyatOf(yeni, 'Akvared'), { fiyat: 154.4, stokta: true });
});

test('fiyatOf: Malawi İzmir (ikas) ve Çikletist (Ticimax, KDV dahil metin)', () => {
  const ma = '{"@type":"Offer","price":"1110.00","priceCurrency":"TRY","availability":"https://schema.org/InStock"}';
  assert.deepEqual(fiyatOf(ma, 'Malawi İzmir'), { fiyat: 1110, stokta: true });
  const ci = '"indirimliFiyati":375,"indirimliFiyatiStr":"₺1.450,00","stokAdedi":0';
  assert.deepEqual(fiyatOf(ci, 'Çikletist Petshop'), { fiyat: 1450, stokta: false });
});

test('kirmiziMi: renk ve bilinen kırmızı tür adları', () => {
  for (const a of ['Rotala Blood Red', 'Alternanthera Reineckii Mini', 'Ludwigia Super Red', 'Rotala Macrandra']) assert.ok(kirmiziMi(a), a);
  for (const a of ['Rotala Rotundifolia', 'Cryptocoryne Wendtii Green', 'Anubias Nana']) assert.ok(!kirmiziMi(a), a);
});

test('bitkiAdi: biçim kelimeleri atılır, cins özellikleri gelir', () => {
  const b = bitkiAdi('rotala-rotundifolia-in-vitro-cup');
  assert.equal(b.ad, 'Rotala rotundifolia');
  assert.equal(b.cins.beslenme, 'su');
  assert.equal(bitkiAdi('tropica-cryptocoryne-wendtii-green-1-2-grow').ad, 'Cryptocoryne wendtii green');
  assert.equal(bitkiAdi('crypto-flamingo-saksi').ad, 'Cryptocoryne flamingo');
});
test('bitkiAdi: bitki olmayan ürün null', () => {
  assert.equal(bitkiAdi('16-22mm-emis-basis-bastonu'), null);
});

test('gubreAdi: gübre ürünleri yakalanır, boyut ve stok kodu atılır', () => {
  assert.equal(gubreAdi('masterline-ii-makro-500-ml-mstlii500').ad, 'Masterline Ii Makro');
  assert.equal(gubreAdi('tropica-premium-nutrition-750ml-bitki-gubresi-5703249001405').ad, 'Tropica Premium Nutrition');
  assert.ok(gubreAdi('dennerle-plants-liquid-low-tech'));
});
test('gubreAdi: gübre olmayanlar elenir', () => {
  for (const s of [
    'tropica-carbon-nutrition-750ml-bitki-gubresi', // sıvı karbon
    'pro-nutrition-prestige-adult-mini-yetiskin-kopek-mamasi',
    'jbl-aeras-micro-plus-l-hava-tasi',
    'fluval-icin-fosfat-giderici-6li-paket',
    'creaqua-delta-pw-led-aydinlatmasi-22w',
    'tropica-nutrition-capsules-10-pcs-kapsul',
    'creaqua-plantie-baglama-teli',
  ]) assert.equal(gubreAdi(s), null, s);
});

const kat = new URL('../data/magaza-katalogu.json', import.meta.url);
test('üretilmiş katalog geçerli (varsa)', { skip: !existsSync(kat) }, () => {
  const k = JSON.parse(readFileSync(kat, 'utf8'));
  const ids = new Set();
  for (const b of k.bitkiler) {
    assert.ok(b.id.startsWith('m-') && !ids.has(b.id), b.id);
    ids.add(b.id);
    assert.ok(['yavas', 'orta', 'hizli'].includes(b.buyume) && ['dusuk', 'orta', 'yuksek'].includes(b.isik) && ['kok', 'su', 'ikisi'].includes(b.beslenme), b.id);
    assert.ok(b.magazalar.length > 0, b.id);
  }
  for (const g of k.gubreler) {
    assert.ok(g.id.startsWith('m-') && !ids.has(g.id), g.id);
    ids.add(g.id);
    assert.equal(g.dogrulandi, false);
  }
});
