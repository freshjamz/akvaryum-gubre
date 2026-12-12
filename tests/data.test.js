import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const load = (f) => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url)));

test('bitki veritabanı: alanlar geçerli ve id\'ler benzersiz', () => {
  const { bitkiler } = load('plants.json');
  const ids = new Set();
  for (const b of bitkiler) {
    assert.ok(b.id && b.ad, JSON.stringify(b));
    assert.ok(!ids.has(b.id), 'tekrar eden id: ' + b.id);
    ids.add(b.id);
    assert.ok(['yavas', 'orta', 'hizli'].includes(b.buyume), b.id);
    assert.ok(['dusuk', 'orta', 'yuksek'].includes(b.isik), b.id);
    assert.ok(['kok', 'su', 'ikisi'].includes(b.beslenme), b.id);
  }
});

test('gübre id\'leri benzersiz', () => {
  const ids = load('fertilizers.json').gubreler.map((g) => g.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('yöntem tablosu: her aralık alt <= üst, takvim günleri 0-6', () => {
  for (const [ad, m] of Object.entries(load('methods.json'))) {
    if (ad.startsWith('_')) continue;
    const tablolar = m.hedefIsik ? Object.values(m.hedefIsik) : [m.hedef];
    for (const t of tablolar) for (const [b, r] of Object.entries(t)) assert.ok(r.aralik[0] <= r.aralik[1], `${ad} ${b}`);
    for (const g of [...(m.takvim.hepsi || []), ...(m.takvim.makro || []), ...(m.takvim.mikro || [])]) assert.ok(g >= 0 && g <= 6, ad);
  }
});

test('HIGHTECH yöntemi: EI ile PPS-Pro arasında, haftada 3 gün', () => {
  const m = load('methods.json');
  assert.deepEqual(m.HIGHTECH.takvim.hepsi, [0, 2, 4]);
  for (const b of ['NO3', 'PO4', 'K']) assert.ok(m.HIGHTECH.hedef[b].aralik[1] <= m.EI.hedef[b].aralik[1], b);
});
