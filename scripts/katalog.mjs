// Mağaza kataloğu güncelleme betiği: node scripts/katalog.mjs
// İki mağazanın herkese açık sitemap dosyalarından ürün adreslerini okur,
// bitki ve gübre ürünlerini ayırır, data/magaza-katalogu.json dosyasını yeniden yazar.
// Bitkiler için ürün sayfası açılmaz. Gübrelerde fiyat için ürün sayfası okunur: ürün Atakan'da varsa yalnızca Atakan,
// yoksa Akvared. robots.txt kurallarına uyar (Akvared: 30 sn bekleme). FIYAT=0 ile fiyat adımı atlanır.
// Gübre İÇERİKLERİ burada üretilmez: mağaza sayfalarında yok. İçerikler data/fertilizers.json'da elle, kaynaklı tutulur.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';

const ROOT = new URL('../', import.meta.url);
const UA = 'akvaryum-gubre-katalog/0.1 (+https://github.com)';
const CACHE = process.env.KATALOG_CACHE; // geliştirirken indirilen XML'leri tekrar kullanmak için klasör

const MAGAZALAR = [
  { ad: 'Atakan Petshop', index: 'https://atakanpetshop.com/sitemap.xml', urunDosyasi: /products\.xml/, bekleme: 1000 },
  { ad: 'Akvared', index: 'https://www.akvared.net/sitemap.xml', urunDosyasi: /sitemap_product_\d+\.xml/, bekleme: 30000 },
  { ad: 'Malawi İzmir', index: 'https://malawiizmir.com/sitemap.xml', urunDosyasi: /products\.xml/, bekleme: 1000 },
  { ad: 'Çikletist Petshop', index: 'https://www.cikletistpetshop.com/sitemap.xml', urunDosyasi: /sitemap\/products\/\d+\.xml/, bekleme: 1000 },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const locs = (xml) => [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1].replace(/&amp;/g, '&'));

async function get(url, bekleme) {
  const key = CACHE && `${CACHE}/${url.replace(/[^a-z0-9]+/gi, '_')}.xml`;
  if (key && existsSync(key)) return readFileSync(key, 'utf8');
  await sleep(bekleme);
  const r = await fetch(url, { headers: { 'user-agent': UA } });
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
  const text = await r.text();
  if (key) { mkdirSync(CACHE, { recursive: true }); writeFileSync(key, text); }
  return text;
}

async function urunAdresleri(m) {
  const index = await get(m.index, 0);
  const out = [];
  for (const u of locs(index).filter((u) => m.urunDosyasi.test(u))) {
    out.push(...locs(await get(u, m.bekleme)));
  }
  return out;
}

// ---- Sınıflandırma (ürün adresindeki kelimelerden) ----
const cinsler = JSON.parse(readFileSync(new URL('data/cinsler.json', ROOT), 'utf8')).cinsler;
const CINS = new Map(Object.entries(cinsler).map(([k, v]) => [k.toLowerCase(), { ad: k, ...v }]));

// Bitki gübresi işaretleri. Güçlü kelime tek başına yeter; zayıf kelime ancak bilinen bir gübre markasıyla birlikte sayılır.
const GUBRE_GUCLU = /(gubre|fertili[sz]|nutrition|nutrient|flourish|plants?-liquid|plantgrow|weekly-fert|daily-fert|mineralmix|plantamin|florena|flore-|aquaflorin|potasflow|kalium|profito|brighty|ferro|enhancer|aqua-plant|multi-?mineral|all-in-one)/;
const GUBRE_ZAYIF = /(makro|mikro|macro|micro|nitrat|phosphat|fosfat|potassium|potasyum|iron|demir|nitrogen|trace|equilibrium|gh-plus|-apt$|-apt-(e|dew|complete|zero|3)$)/;
const MARKA = /(masterline|creaqua|lab-formula|seachem|tropica|dennerle|oase|sera-|tetra|tropical|jbl|easy-?life|(^|-)ada-|aquario|2hr|aquamins)/;
// Bitki gübresi olmayan veya hesapta kullanılamayan ürünler (kök tableti/kapsül, karbon, giderici, mama, ekipman…).
const GUBRE_DEGIL = /(tablet|tabs|kapsul|capsule|caps|stix|kugeln|root|soil|toprak|topragi|terra|substrat|kum|test|co2|karbon|carbo|exalg|excel|cdio|tup|regulator|dosator|giderici|remov|minus|siporax|phosvec|mama|kafes|kedi|kopek|papagan|hamster|kus-|hava-tasi|eldiven|glove|crisps|granules|menu|pellets|sticks|vit-|defence|cichlid|discus|gold-trace|fresh-trace|shrimp|karides|balik|baligi|canli|pakedi|serisi-six|duzenleyici|berraklastir|filtre|led-|aydinlatma|bakteri|ilac|dekor|mati|booster|yosun|baglama|teli|micron|micromec|apt-dew|ocean-nutrition|pro-nutrition|frozen|dondurulmus|skimmer|tutucu|emici|elyaf|de-?nitrat|(^|-)reef(-|$)|epoxy|mikrobiyal|dajana|prosilent|cubuk|zemin|deponit|vitamix|vitamin)/; // APT Dew: teraryum için yaprak spreyi
const isGubre = (s) => !GUBRE_DEGIL.test(s) && (GUBRE_GUCLU.test(s) || (GUBRE_ZAYIF.test(s) && MARKA.test(s)));
const BICIM = new Set(['in', 'vitro', 'invitro', 'exvitro', 'ex', 'buket', 'bunch', 'saksi', 'saksida', 'pot', 'potted', 'adet', 'on', 'siparis', 'cup', 'porsiyon', 'portion', 'grow', 'tropica', 'dennerle', 'aquadeco', 'akvared', 'atakan', 'petshop', 'canli', 'bitki', 'bitkisi', 'akvaryum', 'aquarium', 'plant', 'mother', 'anac', 'kaya', 'rock', 'xl', 'xxl', 'big', 'buyuk', 'kucuk', 'boy', 'cm', 'tc', 'tissue', 'culture', 'ithal', 'yerli', 'ozel', 'tur', 'lu', 'li', 'paket', 'demet', 'kok', 'koklu', 'yapistirilmis', 'tas', 'odun', 'agac', 'yaprakli', 'kutu', 'premium', 'plus', 'bag', 'yeni', 'driftwood', 'sp']);

const title = (w, i) => (i === 0 ? w[0].toUpperCase() + w.slice(1) : w);

function slugOf(url) {
  try { return decodeURIComponent(new URL(url).pathname.split('/').filter(Boolean).pop() || '').toLowerCase(); } catch { return ''; }
}

// Kırmızı/turuncu türler: ad içindeki renk veya bilinen kırmızı tür kelimesine göre (tahmini).
const KIRMIZI = /\b(red|rubra|rubrum|rubin|blood|ruby|scarlet|pink|rosea|roseus|rosaefolia|orange|colorata|kirmizi|reineckii|macrandra|wallichii|hra|aflame|sunset|ramosior|wayanad|pantanal|senegalensis|pedicellata|meta|sphaerocarpa|aromatica|alternanthera)\b/i;
export const kirmiziMi = (ad) => KIRMIZI.test(ad) && !/\bgreen\b/i.test(ad);

export function bitkiAdi(slug) {
  const words = slug.split('-').filter(Boolean);
  const i = words.findIndex((w) => CINS.has(w));
  if (i < 0) return null;
  const cins = CINS.get(words[i]);
  const rest = words.slice(i + 1).filter((w) => !BICIM.has(w) && !/^\d/.test(w) && w.length > 1 && !/^[0-9a-f]{6,}$/.test(w));
  const ad = [cins.ad, ...rest.slice(0, 3)].map(title).join(' ');
  return { ad, cins };
}

export function gubreAdi(slug) {
  if (!isGubre(slug)) return null;
  if ([...CINS.keys()].some((c) => slug.split('-').includes(c))) return null; // bitki ürünü
  // Boyut ve stok kodlarını at (rakam içeren kelimeler; "2hr" marka adı hariç).
  // Tek haneli sürüm numarası korunur ("apt-1", "flore-4"); ardından birim geliyorsa boyuttur ("1-lt") ve atılır.
  const parts = slug.split('-');
  const surum = (w, i) => /^\d$/.test(w) && !/^(ml|lt|l|litre|gr|g|kg|cc|adet|parca)$/.test(parts[i + 1] || '') && i > 0;
  const words = parts.filter((w, i) => w && (w === '2hr' || surum(w, i) || !/\d/.test(w)) && !['ml', 'lt', 'gr', 'kg', 'cc', 'g', 'litre', 'sivi', 'bitki', 'gubresi', 'gubre', 'akvaryum'].includes(w));
  if (words.length < 2) return null; // "Makro", "Potasyum" gibi markasız tek kelime: hangi ürün olduğu belirsiz
  return { ad: words.map((w) => w[0].toUpperCase() + w.slice(1)).join(' '), tur: /(toz|powder|tuz|salt|kg$)/.test(slug) ? 'toz' : 'sivi' };
}

// Ürün adresindeki boyut: "250ml", "1-lt", "500gr", "1000-gr", "1kg" -> { miktar, birim }
export function boyOf(slug) {
  const m = slug.match(/(?:^|-)(\d+(?:[.,]\d+)?)-?(ml|lt|l|litre|gr|g|kg)(?=-|$)/);
  if (!m) return null;
  const n = parseFloat(m[1].replace(',', '.'));
  const b = m[2];
  return b === 'ml' ? { miktar: n, birim: 'ml' } : ['lt', 'l', 'litre'].includes(b) ? { miktar: n * 1000, birim: 'ml' }
    : b === 'kg' ? { miktar: n * 1000, birim: 'g' } : { miktar: n, birim: 'g' };
}

// Ürün sayfasından fiyat ve stok. Atakan: schema.org Offer; Akvared: .product-price kutusu.
export function fiyatOf(html, magaza) {
  if (magaza === 'Çikletist Petshop') { // Ticimax: KDV dahil indirimli fiyat metni ve stok adedi
    const m = html.match(/"indirimliFiyatiStr":"₺([\d.]+,\d{2})"/);
    const s = html.match(/"stokAdedi":([\d.]+)/);
    return m ? { fiyat: +m[1].replace(/\./g, '').replace(',', '.'), stokta: s ? +s[1] > 0 : true } : null;
  }
  if (magaza === 'Atakan Petshop' || magaza === 'Malawi İzmir') { // ikas: schema.org Offer
    const m = html.match(/"@type":"Offer"[^}]*?"price":"([\d.]+)"[^}]*?"availability":"https:\/\/schema\.org\/(\w+)"/);
    return m ? { fiyat: +m[1], stokta: m[2] === 'InStock' } : null;
  }
  // Akvared: "1.082,50 TL" veya "₺154,40"; indirimde güncel fiyat product-price-new kutusundadır.
  const m = html.match(/class="product-price-new[^"]*">\s*₺?\s*([\d.]+,\d{2})/) || html.match(/class="product-price[^"]*">\s*₺?\s*([\d.]+,\d{2})/);
  return m ? { fiyat: +m[1].replace(/\./g, '').replace(',', '.'), stokta: !/Tükendi|Stokta yok/i.test(html) } : null;
}

const keyOf = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Her gübre için mağazalardaki bütün boyların fiyatı. Akvared yavaş (30 sn/sayfa):
// yalnızca başka mağazada bulunmayan gübrelerde okunur.
async function fiyatlariOku(fiyatAdres) {
  const out = {};
  let n = 0;
  for (const [id, magazalar] of [...fiyatAdres].sort()) {
    const hizli = MAGAZALAR.filter((x) => magazalar[x.ad] && x.bekleme < 30000);
    const secili = hizli.length ? hizli : MAGAZALAR.filter((x) => magazalar[x.ad]);
    const list = [];
    for (const m of secili) for (const url of magazalar[m.ad]) {
      await sleep(m.bekleme);
      try {
        const r = await fetch(url, { headers: { 'user-agent': UA } });
        if (!r.ok) { console.error(`fiyat ${url}: HTTP ${r.status}`); continue; }
        const f = fiyatOf(await r.text(), m.ad);
        if (f && f.fiyat > 0) list.push({ magaza: m.ad, url, ...(boyOf(slugOf(url)) || {}), ...f });
        n++;
      } catch (e) { console.error(`fiyat ${url}: ${e.message}`); }
    }
    if (list.length) out[id] = list.sort((a, b) => (a.miktar || 0) - (b.miktar || 0) || a.fiyat - b.fiyat);
  }
  console.log(`Fiyat: ${n} sayfa okundu, ${Object.keys(out).length} gübre`);
  return out;
}

async function main() {
  const curatedPlants = JSON.parse(readFileSync(new URL('data/plants.json', ROOT), 'utf8')).bitkiler;
  const curatedFerts = JSON.parse(readFileSync(new URL('data/fertilizers.json', ROOT), 'utf8')).gubreler;
  const curatedPlantKeys = new Set(curatedPlants.map((p) => keyOf(p.ad.split(/[ (]/).slice(0, 2).join(' '))));
  const curatedFertKeys = new Set(curatedFerts.flatMap((f) => [keyOf(f.ad), ...(f.eslesme || [])]));
  const curatedFertId = new Map(curatedFerts.flatMap((f) => [keyOf(f.ad), ...(f.eslesme || [])].map((k) => [k, f.id])));
  const fiyatAdres = new Map(); // gübre id -> { magaza -> [url] }
  const adresEkle = (id, magaza, url) => {
    const o = fiyatAdres.get(id) || {};
    (o[magaza] ||= []).includes(url) || o[magaza].push(url);
    fiyatAdres.set(id, o);
  };

  const bitkiler = new Map();
  const gubreler = new Map();
  const ozet = {};
  for (const m of MAGAZALAR) {
    let urls;
    try { urls = await urunAdresleri(m); } catch (e) { console.error(`${m.ad} okunamadı: ${e.message}`); ozet[m.ad] = 'HATA: ' + e.message; continue; }
    let nb = 0, ng = 0;
    for (const url of urls) {
      const slug = slugOf(url);
      const b = bitkiAdi(slug);
      if (b) {
        nb++;
        const id = 'm-' + keyOf(b.ad);
        const e = bitkiler.get(id) || { id, ad: b.ad, buyume: b.cins.buyume, isik: b.cins.isik, beslenme: b.cins.beslenme, ...(kirmiziMi(b.ad) ? { kirmizi: true } : {}), tahmini: true, magazalar: {} };
        e.magazalar[m.ad] ??= url;
        bitkiler.set(id, e);
        continue;
      }
      const g = gubreAdi(slug);
      if (g) {
        ng++;
        const id = 'm-' + keyOf(g.ad);
        if (curatedFertKeys.has(keyOf(g.ad))) { adresEkle(curatedFertId.get(keyOf(g.ad)), m.ad, url); continue; }
        adresEkle(id, m.ad, url);
        const e = gubreler.get(id) || { id, marka: '', ad: g.ad, tur: g.tur, yogunluk: null, icerik: [], kaynak: url, dogrulama_tarihi: null, dogrulandi: false, magazalar: {} };
        e.magazalar[m.ad] ??= url;
        gubreler.set(id, e);
      }
    }
    ozet[m.ad] = { urun: urls.length, bitkiUrunu: nb, gubreUrunu: ng };
  }

  // Elle düzenlenmiş listede aynı tür varsa onu kullan (çift kayıt olmasın).
  const plantList = [...bitkiler.values()].filter((p) => !curatedPlantKeys.has(keyOf(p.ad.split(' ').slice(0, 2).join(' '))));
  const toArr = (o) => Object.entries(o).map(([magaza, url]) => ({ magaza, url }));
  const out = {
    _aciklama: 'OTOMATİK ÜRETİLİR (node scripts/katalog.mjs). Elle düzenlemeyin; değişiklikleri data/plants.json, data/fertilizers.json veya data/cinsler.json dosyasına yapın. Bitki özellikleri cinse göre tahmindir. Gübre içerikleri mağazalarda yayımlanmadığı için boştur.',
    olusturma: new Date().toISOString().slice(0, 10),
    ozet,
    bitkiler: plantList.map((p) => ({ ...p, magazalar: toArr(p.magazalar) })).sort((a, b) => a.ad.localeCompare(b.ad)),
    gubreler: [...gubreler.values()].map((g) => ({ ...g, magazalar: toArr(g.magazalar) })).sort((a, b) => a.ad.localeCompare(b.ad)),
  };
  if (process.env.FIYAT !== '0') {
    out.fiyatTarihi = new Date().toISOString().slice(0, 10);
    out.fiyatlar = await fiyatlariOku(fiyatAdres);
  }
  writeFileSync(new URL('data/magaza-katalogu.json', ROOT), JSON.stringify(out, null, 1) + '\n');
  console.log(JSON.stringify(ozet, null, 2));
  console.log(`Yazıldı: ${out.bitkiler.length} bitki, ${out.gubreler.length} gübre -> data/magaza-katalogu.json`);
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop())) main();
