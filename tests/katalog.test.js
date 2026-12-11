import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { bitkiAdi, gubreAdi, kirmiziMi } from '../scripts/katalog.mjs';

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
