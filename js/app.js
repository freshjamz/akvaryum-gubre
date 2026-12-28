import tr from '../lang/tr.js';
import { computePlan, netVolume, LEAD_ORDER, suggestMethod, lightLevel, migrateSelections, recommendFerts, satistakiler, yeterSureler } from './calc.js';
import { LABEL_FORMS, UNITS, fertProfile } from './units.js';

const t = (k, v = {}) => String(tr[k] ?? k).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? '');
const $ = (s) => document.querySelector(s);
const fmt = (n, d = 2) => (Number.isFinite(n) ? n.toLocaleString('tr-TR', { maximumFractionDigits: d }) : '∞');
const fmtDose = (x, birim) => fmt(x, birim === 'g' ? 2 : 1) + ' ' + birim;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (v === true) e.setAttribute(k, '');
    else if (v !== false && v != null) e.setAttribute(k, v);
  }
  for (const c of kids.flat(Infinity)) if (c != null && c !== false) e.append(c instanceof Node ? c : String(c));
  return e;
}

// ---------- Veri ve doğrulama (localStorage ve içe aktarılan dosya güvenilmez kabul edilir) ----------
const KEY = 'akvaryumGubre.v1';
const db = { methods: {}, ferts: [], plants: [], fiyat: {} };

function newTank() {
  return cleanTank({ id: uid(), ad: t('yeniAkvaryum'), brut: 60, suDegisimi: 50, isik: { saat: 7 } });
}

function cleanTank(x) {
  x = x && typeof x === 'object' ? x : {};
  const num = (v, min = 0, max = 1e6) => {
    const n = Number(v);
    return v === null || v === undefined || v === '' || !Number.isFinite(n) ? null : Math.min(max, Math.max(min, n));
  };
  const pick = (v, ok, def) => (ok.includes(v) ? v : def);
  return {
    id: typeof x.id === 'string' ? x.id.slice(0, 40) : uid(),
    ad: typeof x.ad === 'string' ? x.ad.slice(0, 60) : t('yeniAkvaryum'),
    brut: num(x.brut), net: num(x.net),
    netYuzde: num(x.netYuzde, 50, 100) ?? 80,
    suDegisimi: num(x.suDegisimi, 0, 100) ?? 50,
    isik: { seviye: pick(x.isik?.seviye, ['dusuk', 'orta', 'yuksek'], 'orta'), par: num(x.isik?.par, 0, 3000), saat: num(x.isik?.saat, 0, 24) },
    co2: { tip: pick(x.co2?.tip, ['yok', 'likit', 'basincli'], 'yok'), ppm: num(x.co2?.ppm, 0, 200), renk: pick(x.co2?.renk, ['', 'mavi', 'yesil', 'sari'], '') },
    bitkiler: Array.isArray(x.bitkiler) ? x.bitkiler.filter((s) => typeof s === 'string') : [],
    yogunluk: pick(x.yogunluk, ['az', 'orta', 'sik'], 'orta'),
    musluk: Object.fromEntries(['NO3', 'PO4', 'K', 'Fe', 'Ca', 'Mg', 'GH', 'KH'].map((k) => [k, num(x.musluk?.[k], 0, 1000)])),
    canlilar: { karides: !!x.canlilar?.karides, salyangoz: !!x.canlilar?.salyangoz },
    gubreler: Array.isArray(x.gubreler)
      ? x.gubreler.filter((g) => g && typeof g.id === 'string').map((g) => ({ id: g.id, ana: LEAD_ORDER.includes(g.ana) ? g.ana : null, doz: Number(g.doz) > 0 ? Math.min(Number(g.doz), 10000) : null }))
      : [],
    yontem: pick(x.yontem, ['otomatik', 'EI', 'HIGHTECH', 'PPS', 'LEAN', 'LOWTECH'], 'otomatik'),
  };
}

function cleanFert(f) {
  if (!f || typeof f.ad !== 'string' || !f.ad.trim()) return null;
  const icerik = Array.isArray(f.icerik)
    ? f.icerik
        .filter((r) => r && LABEL_FORMS[r.besin] && UNITS.includes(r.birim) && r.deger !== '' && Number(r.deger) >= 0)
        .map((r) => ({ besin: r.besin, deger: Number(r.deger), birim: r.birim }))
    : [];
  const y = Number(f.yogunluk);
  return {
    id: typeof f.id === 'string' && f.id ? f.id.slice(0, 60) : 'ozel-' + uid(),
    ozel: true, marka: f.marka || '', ad: f.ad.trim().slice(0, 80),
    tur: f.tur === 'toz' ? 'toz' : 'sivi',
    yogunluk: f.yogunluk !== null && f.yogunluk !== '' && y > 0 ? y : null,
    icerik, kaynak: 'kullanıcı girişi', dogrulama_tarihi: null, dogrulandi: false,
  };
}

function normalizeState(s) {
  const tanklar = Array.isArray(s?.tanklar) && s.tanklar.length ? s.tanklar.map(cleanTank) : [newTank()];
  const ozelGubreler = Array.isArray(s?.ozelGubreler) ? s.ozelGubreler.map(cleanFert).filter(Boolean) : [];
  const seciliId = tanklar.some((x) => x.id === s?.seciliId) ? s.seciliId : tanklar[0].id;
  return { tanklar, ozelGubreler, seciliId };
}

function loadState() {
  try { return normalizeState(JSON.parse(localStorage.getItem(KEY))); } catch { return normalizeState(null); }
}
let state = loadState();
const save = () => localStorage.setItem(KEY, JSON.stringify(state));
const tank = () => state.tanklar.find((x) => x.id === state.seciliId);

// Kullanıcının kendi kaydı aynı id'li veritabanı kaydının yerine geçer.
function allFerts() {
  const m = new Map(db.ferts.map((f) => [f.id, f]));
  for (const o of state.ozelGubreler) m.set(o.id, o);
  return [...m.values()];
}

const getPath = (o, p) => p.split('.').reduce((a, k) => a?.[k], o);
function setPath(o, p, v) {
  const ks = p.split('.');
  ks.slice(0, -1).reduce((a, k) => a[k], o)[ks.at(-1)] = v;
}

// ---------- Arayüz ----------
function applyI18n() {
  document.querySelectorAll('[data-i18n]').forEach((e) => (e.textContent = t(e.dataset.i18n)));
  document.querySelectorAll('[data-i18n-ph]').forEach((e) => (e.placeholder = t(e.dataset.i18nPh)));
  document.title = t('baslik');
}

function renderTankSelect() {
  $('#tankSec').replaceChildren(...state.tanklar.map((x) => el('option', { value: x.id, selected: x.id === state.seciliId }, x.ad || '—')));
  $('#btnSil').disabled = state.tanklar.length < 2;
}

function fillForm() {
  const tk = tank();
  document.querySelectorAll('[data-path]').forEach((inp) => {
    const v = getPath(tk, inp.dataset.path);
    if (inp.type === 'checkbox') inp.checked = !!v;
    else inp.value = v ?? '';
  });
}

// Uzun listelerde: seçililer her zaman, arama yoksa elle düzenlenmiş kayıtlar, aramada eşleşenler; en çok LIMIT.
const LIMIT = 60;
function visible(list, selectedIds, q) {
  // Her kelime ayrı aranır: "creaqua low tech" -> "Creaqua Plant Nutrient Grow Low Tech" bulunur.
  const words = q.toLocaleLowerCase('tr').split(/\s+/).filter(Boolean);
  const hit = (x) => { const s = `${x.marka || ''} ${x.ad}`.toLocaleLowerCase('tr'); return words.every((w) => s.includes(w)); };
  const sel = list.filter((x) => selectedIds.includes(x.id));
  const rest = list.filter((x) => !selectedIds.includes(x.id) && (words.length ? hit(x) : !x.magazalar));
  return { items: [...sel, ...rest.slice(0, LIMIT)], more: Math.max(0, rest.length - LIMIT) };
}
const moreNote = (n) => (n ? el('p', { class: 'hint' }, t('dahaFazla', { n })) : null);
// ---- Fiyatlar (magaza-katalogu.json → fiyatlar: id -> boylar, küçükten büyüğe) ----
const fmtTL = (n) => n.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' TL';
const boyText = (x) => (x.miktar ? `${fmt(x.miktar, 0)} ${x.birim}` : '');
const fiyatlar = (id) => db.fiyat[id] || [];
// Önerilen şişe: stokta olan en küçük boy (yoksa en küçük boy).
const ilkFiyat = (id) => fiyatlar(id).find((x) => x.stokta) || fiyatlar(id)[0] || null;
const urunUrl = (f) => ilkFiyat(f.id)?.url || f.magazalar?.[0]?.url || null;
const urunLink = (f, text = f.ad) => (urunUrl(f) ? el('a', { href: urunUrl(f), target: '_blank', rel: 'noopener' }, text) : text);
const fiyatSpan = (x) => [x.magaza, boyText(x), fmtTL(x.fiyat)].filter(Boolean).join(' · ') + (x.stokta ? '' : ` (${t('stokYok')})`);
// Haftalık doza göre en uygun şişe: RAF_HAFTA içinde biten boylar arasında birim fiyatı en düşük olan;
// hiçbiri o sürede bitmiyorsa en küçük boy. Stokta olanlar tercih edilir.
// shortcut: [doğrulanmadı] açılmış gübre için 6 ay (26 hafta) sabit; üretici raf ömrü verisi eklenirse ürüne göre alınmalı.
const RAF_HAFTA = 26;
function enIyiBoy(id, haftalik, birim) {
  const l = fiyatlar(id);
  const stok = l.some((x) => x.stokta) ? l.filter((x) => x.stokta) : l;
  const olculu = stok.filter((x) => x.miktar > 0 && x.birim === birim);
  if (!olculu.length || !(haftalik > 0)) return ilkFiyat(id);
  const yeter = olculu.filter((x) => x.miktar / haftalik <= RAF_HAFTA);
  if (!yeter.length) return olculu[0]; // en küçük boy (liste küçükten büyüğe)
  return yeter.reduce((a, b) => (b.fiyat / b.miktar < a.fiyat / a.miktar ? b : a));
}
// Elle girilen dozda her şişe boyunun kaç hafta yettiği.
const sureText = (d) => yeterSureler(fiyatlar(d.id), d.haftalik, d.birim)
  .map((x) => `${fmt(x.miktar, 0)} ${d.birim} ${x.hafta < 1 ? t('birHaftadanAz') : t('yaklasikHafta', { n: Math.floor(x.hafta) })}`).join(' · ');
// Bütün boylar mağazaya göre gruplu (sıralama kararlı: mağaza içinde küçükten büyüğe).
const fiyatMeta = (f) => {
  const l = [...fiyatlar(f.id)].sort((a, b) => a.magaza.localeCompare(b.magaza, 'tr'));
  return l.length
    ? [' · ', l.map((x, i) => [i ? (l[i - 1].magaza === x.magaza ? ', ' : ' · ') : '', el('a', { href: x.url, target: '_blank', rel: 'noopener' }, (i && l[i - 1].magaza === x.magaza ? '' : x.magaza + ' ') + [boyText(x), fmtTL(x.fiyat)].filter(Boolean).join(' ') + (x.stokta ? '' : ` (${t('stokYok')})`))])]
    : shopMeta(f);
};
const shopMeta = (x) => (x.magazalar?.length ? [' · ', t('satildigiYer'), ': ', x.magazalar.map((m, i) => [i ? ', ' : '', el('a', { href: m.url, target: '_blank', rel: 'noopener' }, m.magaza)])] : null);

function renderPlants() {
  const tk = tank();
  const { items: list, more } = visible(db.plants, tk.bitkiler, $('#bitkiAra').value);
  const items = list
    .map((p) =>
      el('div', { class: 'item' },
        el('label', { class: 'check' },
          el('input', { type: 'checkbox', checked: tk.bitkiler.includes(p.id), onchange: (e) => {
            tk.bitkiler = e.target.checked ? [...tk.bitkiler, p.id] : tk.bitkiler.filter((id) => id !== p.id);
            changed();
          } }),
          el('span', {}, p.ad, p.beslenme === 'kok' ? el('span', { class: 'badge' }, t('beslenme_kok')) : null, p.kirmizi ? el('span', { class: 'badge' }, t('kirmiziEtiket')) : null, p.tahmini ? el('span', { class: 'badge' }, t('tahminiEtiket')) : null)),
        el('div', { class: 'meta' }, `${t('buyume_' + p.buyume)} · ${t('isikSeviye').toLocaleLowerCase('tr')}: ${t(p.isik).toLocaleLowerCase('tr')} · ${t('beslenme_' + p.beslenme)}`, shopMeta(p))));
  $('#bitkiListe').replaceChildren(...items, moreNote(more) ?? '');
}

const icerikOzet = (f) => (f.icerik.length ? f.icerik.map((r) => `${r.besin} ${fmt(r.deger, 4)} ${r.birim}`).join(' · ') : t('icerikYokEtiket'));

function renderFerts() {
  const tk = tank();
  const { items: list, more } = visible(allFerts(), tk.gubreler.map((g) => g.id), $('#gubreAra').value);
  const items = list.map((f) => {
    const sel = tk.gubreler.find((g) => g.id === f.id);
    const present = LEAD_ORDER.filter((n) => fertProfile(f).mg[n] > 0);
    return el('div', { class: 'item' },
      el('label', { class: 'check' },
        el('input', { type: 'checkbox', checked: !!sel, onchange: (e) => {
          tk.gubreler = e.target.checked ? [...tk.gubreler, { id: f.id, ana: null }] : tk.gubreler.filter((g) => g.id !== f.id);
          changed(true);
        } }),
        el('span', {}, urunLink(f),
          !f.icerik.length ? el('span', { class: 'badge bad' }, t('icerikYokEtiket'))
            : !f.dogrulandi ? el('span', { class: 'badge' }, t('dogrulanmadiEtiket')) : null)),
      el('div', { class: 'meta' }, icerikOzet(f),
        f.kaynak?.startsWith('http') ? [' · ', el('a', { href: f.kaynak, target: '_blank', rel: 'noopener' }, t('kaynak'))] : f.kaynak ? ` · ${f.kaynak}` : null,
        fiyatMeta(f),
        f.not ? el('div', {}, f.not) : null),
      el('div', { class: 'sub' },
        sel && present.length > 1
          ? el('label', {}, t('anaBesin'),
              el('select', { onchange: (e) => { sel.ana = e.target.value || null; changed(); } },
                el('option', { value: '' }, '—'),
                present.map((n) => el('option', { value: n, selected: sel.ana === n }, n))))
          : null,
        sel && f.icerik.length
          ? el('label', {}, t('elleDoz', { b: f.tur === 'toz' ? 'g' : 'ml' }),
              el('input', { type: 'number', min: '0', step: '0.1', inputmode: 'decimal', value: sel.doz ?? '', placeholder: t('otomatikDoz'), style: 'width:7em',
                onchange: (e) => { const v = Number(String(e.target.value).replace(',', '.')); sel.doz = v > 0 ? Math.min(v, 10000) : null; changed(); } }))
          : null,
        el('button', { type: 'button', class: 'ghost small', onclick: () => openEditor(f) }, f.icerik.length ? t('duzenle') : t('icerikGir'))));
  });
  $('#gubreListe').replaceChildren(...items, moreNote(more) ?? '');
}

function updateDynamic() {
  const tk = tank();
  $('#netIpucu').textContent = tk.net > 0 ? '' : t('netBos', { y: tk.netYuzde, v: fmt(netVolume(tk), 1) });
  $('#co2Detay').hidden = tk.co2.tip !== 'basincli';
  const oner = suggestMethod(tk.co2.tip, lightLevel(tk.isik));
  $('#yontemSec').options[0].textContent = t('yontem_otomatik', { y: t('kisa_' + oner) });
}

const BAD = new Set(['bakir', 'cokFazla', 'birikim', 'co2Sari', 'suDegisimiYok']);

function renderResult() {
  const tk = tank();
  const ferts = tk.gubreler.map((g) => allFerts().find((f) => f.id === g.id)).filter(Boolean);
  const plan = computePlan({ tank: tk, methods: db.methods, ferts, plants: db.plants });
  const out = [el('h2', {}, t('sonuc')), el('p', { class: 'note' }, t('notBaslangic'))];
  if (plan.hata) {
    out.push(el('p', {}, t('hata_' + plan.hata)));
    return $('#sonuc').replaceChildren(...out);
  }
  out.push(el('p', { class: 'hint' }, t('ozet', { yontem: t('kisa_' + plan.methodId), v: fmt(plan.V, 1), isik: t(plan.light), yuk: Math.round(plan.load * 100) })));

  if (plan.doses.length) {
    out.push(el('h3', {}, t('dozlar')));
    for (const d of plan.doses) {
      out.push(el('div', { class: 'dose' },
        el('strong', {}, d.ad), d.dogrulandi ? null : el('span', { class: 'badge' }, t('dogrulanmadiEtiket')), d.elle ? el('span', { class: 'badge' }, t('elleEtiket')) : null,
        el('div', {}, el('span', { class: 'big' }, fmtDose(d.dozBasi, d.birim)), ` × ${d.gunler.length} · ${t('haftalik')}: ${fmtDose(d.haftalik, d.birim)}`),
        el('div', { class: 'hint' }, `${t('gunler')}: ${d.gunler.map((g) => t('gun' + g)).join(', ')}${d.ana && !d.elle ? ` · ${t('anaBesin')}: ${d.ana}` : ''}`),
        d.elle ? el('div', { class: 'hint' }, `${t('neKadarYeter')}: ${sureText(d)}`) : null));
    }
  }

  out.push(el('h3', {}, t('tablo')),
    el('div', { class: 'scroll' }, el('table', {},
      el('thead', {}, el('tr', {}, ['besin', 'hedef', 'eklenen', 'muslukKatki', 'durum'].map((k) => el('th', {}, t(k))))),
      el('tbody', {}, plan.rows.map((r) => el('tr', {},
        el('td', {}, r.besin),
        el('td', {}, r.hedef == null ? '—' : fmt(r.hedef), r.hedefDogrulandi === false ? el('span', { class: 'badge', title: t('dogrulanmadiEtiket') }, '?') : null),
        el('td', {}, fmt(r.gubre, r.besin === 'Cu' ? 4 : 2)),
        el('td', {}, fmt(r.musluk)),
        el('td', { class: r.durum ? 's-' + r.durum : '' }, r.durum ? t('durum_' + r.durum) : '—')))))));

  out.push(el('h3', {}, t('takvim')),
    el('div', { class: 'week' }, [0, 1, 2, 3, 4, 5, 6].map((g) => el('div', {},
      el('b', {}, t('gun' + g)),
      plan.doses.filter((d) => d.gunler.includes(g) && d.dozBasi > 0).map((d) => el('div', {}, `${d.ad}: ${fmtDose(d.dozBasi, d.birim)}`)),
      g === plan.suDegisimiGunu ? el('div', {}, t('suDegisimiGunu', { w: tk.suDegisimi })) : null))));

  if (plan.warnings.length) {
    out.push(el('h3', {}, t('uyarilar')),
      el('ul', { class: 'warns' }, plan.warnings.map((w) => el('li', { class: BAD.has(w.kod) ? 'bad' : '' },
        t('u_' + w.kod, { ...w, gubreler: w.gubreler?.join(', '), bitkiler: w.bitkiler?.join(', '), yuzde: w.yuzde, cu: fmt(w.cu, 4), deger: fmt(w.deger, 1), sinir: fmt(w.sinir, 1) })))));
  }
  $('#sonuc').replaceChildren(...out);
}

let oneriAcik = false;
let oneriKoru = true; // seçili gübreler varsa öneri onları koruyup eksikleri tamamlar
function renderOneri() {
  const tk = tank();
  const out = [el('h2', {}, t('oneriBaslik')), el('p', { class: 'hint' }, t('oneriAcikla')),
    el('button', { type: 'button', class: oneriAcik ? 'ghost' : '', onclick: () => { oneriAcik = !oneriAcik; renderOneri(); } }, t(oneriAcik ? 'oneriGizle' : 'oneriGoster'))];
  if (oneriAcik) {
    if (!tk.bitkiler.length) out.push(el('p', { class: 'note' }, t('oneriBitkiYok')));
    const ferts = allFerts();
    const ad = (id) => ferts.find((f) => f.id === id)?.ad ?? id;
    const elde = tk.gubreler.filter((g) => ferts.some((f) => f.id === g.id));
    const koru = elde.length > 0 && oneriKoru;
    if (elde.length) out.push(el('label', { class: 'check' },
      el('input', { type: 'checkbox', checked: koru, onchange: (e) => { oneriKoru = e.target.checked; renderOneri(); } }),
      ' ' + t('oneriKoru', { ad: elde.map((g) => ad(g.id)).join(', ') })));
    // Korunan (elimdeki) ve kullanıcının kendi eklediği gübre mağazada olmasa da kalır.
    const adaylar = satistakiler(ferts, db.fiyat, new Set([...(koru ? elde : []), ...state.ozelGubreler].map((g) => g.id)));
    const recs = recommendFerts({ tank: tk, methods: db.methods, ferts: adaylar, plants: db.plants, sabit: koru ? elde : [] });
    if (!recs.length) out.push(el('p', {}, t('oneriYok')));
    recs.forEach((r, i) => out.push(el('div', { class: 'dose' },
      el('strong', {}, t('oneriSecenek', { n: i + 1 })),
      koru && !r.ekler.length ? el('span', { class: 'badge' }, t('oneriYeterli'))
        : !koru && r.ids.length === 1 ? el('span', { class: 'badge' }, t('oneriTek')) : null,
      el('ul', {}, r.plan.doses.map((d) => {
        const f = ferts.find((x) => x.id === d.id) || { id: d.id, ad: d.ad };
        const fy = enIyiBoy(d.id, d.haftalik, d.birim);
        const ay = fy?.miktar > 0 && fy.birim === d.birim ? (d.haftalik * 30 / 7 * fy.fiyat) / fy.miktar : null;
        const hafta = ay != null && d.haftalik > 0 ? Math.round(fy.miktar / d.haftalik) : null;
        return el('li', {}, fy ? el('a', { href: fy.url, target: '_blank', rel: 'noopener' }, d.ad) : urunLink(f, d.ad), `: ${fmtDose(d.haftalik, d.birim)} / ${t('haftalik').toLowerCase()}`,
          koru && r.ekler.includes(d.id) ? el('span', { class: 'badge' }, t('oneriYeni')) : null,
          fy ? el('div', { class: 'hint' }, fiyatSpan(fy), hafta != null ? ' · ' + t('yeterHafta', { n: hafta }) : '', ay != null ? ' · ' + t('aylikMaliyet', { tl: fmtTL(ay) }) : '') : el('div', { class: 'hint' }, t('fiyatYok')));
      })),
      (() => {
        // Alınacak şişeler: elimdeki korunuyorsa yalnızca yeni ürünler; değilse hepsi.
        const boy = (id) => { const d = r.plan.doses.find((x) => x.id === id); return d ? enIyiBoy(id, d.haftalik, d.birim) : ilkFiyat(id); };
        const al = (koru ? r.ekler : r.ids).map(boy);
        const ay = r.plan.doses.map((d) => { const b = boy(d.id); return b?.miktar > 0 && b.birim === d.birim ? (d.haftalik * 30 / 7 * b.fiyat) / b.miktar : null; });
        const parts = [];
        if (al.length && al.every(Boolean)) parts.push(t('oneriToplam', { tl: fmtTL(al.reduce((s, x) => s + x.fiyat, 0)) }));
        if (ay.every((x) => x != null)) parts.push(t('oneriAylik', { tl: fmtTL(ay.reduce((s, x) => s + x, 0)) }));
        return parts.length ? el('p', { class: 'hint' }, el('strong', {}, parts.join(' · '))) : null;
      })(),
      el('div', { class: 'hint' }, r.plan.rows.filter((x) => x.durum).map((x, k) => {
        // Ca/Mg çoğunlukla musluktan gelir; musluk değeri girilmemişse "eksik" yerine bunu söyle.
        const muslukYok = (x.besin === 'Ca' || x.besin === 'Mg') && x.durum === 'eksik' && !(Number(tk.musluk?.[x.besin]) > 0);
        return [k ? ' · ' : '', x.besin + ' ', muslukYok ? el('span', { class: 'hint' }, t('oneriMuslukYok')) : el('span', { class: 's-' + x.durum }, t('durum_' + x.durum))];
      })),
      koru && !r.ekler.length ? null : el('button', { type: 'button', class: 'ghost small', onclick: () => {
        const msg = koru ? t('oneriEkleOnay', { ad: r.ekler.map(ad).join(', ') }) : t('oneriUygulaOnay', { ad: r.ids.map(ad).join(', ') });
        if (!confirm(msg)) return;
        // Korunan gübreler kalır (ana besinleri öneridekiyle aynı sabitlenir); yeni ürünler eklenir.
        tk.gubreler = koru ? r.secim : r.ids.map((id) => ({ id, ana: null }));
        changed(true);
      } }, t(koru ? 'oneriEkle' : 'oneriUygula')))));
  }
  $('#oneri').replaceChildren(...out);
}

function changed(fertsToo = false) {
  save();
  updateDynamic();
  if (fertsToo) renderFerts();
  renderResult();
  if (oneriAcik) renderOneri();
}

function renderAll() {
  renderTankSelect();
  fillForm();
  renderPlants();
  renderFerts();
  updateDynamic();
  renderResult();
  renderOneri();
}

// ---------- Gübre düzenleyici ----------
let editingId = null;
const dialog = $('#gubreDialog');
const gform = $('#gubreForm');

function addRow(r = {}) {
  const row = el('div', { class: 'satir' },
    el('label', {}, t('besin'), el('select', { name: 'besin' }, Object.keys(LABEL_FORMS).map((k) => el('option', { value: k, selected: r.besin === k }, k)))),
    el('label', {}, t('deger'), el('input', { name: 'deger', type: 'number', min: '0', step: 'any', inputmode: 'decimal', value: r.deger ?? '' })),
    el('label', {}, t('birim'), el('select', { name: 'birim' }, UNITS.map((u) => el('option', { value: u, selected: r.birim === u }, u)))),
    el('button', { type: 'button', class: 'ghost small', 'aria-label': t('sil'), onclick: () => row.remove() }, '×'));
  $('#satirlar').append(row);
}

function openEditor(f) {
  editingId = f?.id ?? null;
  gform.ad.value = f?.ad ?? '';
  gform.tur.value = f?.tur ?? 'sivi';
  gform.yogunluk.value = f?.yogunluk ?? '';
  $('#satirlar').replaceChildren();
  (f?.icerik?.length ? f.icerik : [{ besin: 'NO3', birim: 'mg/ml' }]).forEach(addRow);
  $('#btnGubreSil').hidden = !state.ozelGubreler.some((o) => o.id === editingId);
  dialog.showModal();
}

dialog.addEventListener('close', () => {
  if (dialog.returnValue !== 'ok') return;
  const icerik = [...$('#satirlar').children].map((r) => ({
    besin: r.querySelector('[name=besin]').value, deger: r.querySelector('[name=deger]').value, birim: r.querySelector('[name=birim]').value,
  }));
  const base = allFerts().find((f) => f.id === editingId);
  const f = cleanFert({ id: editingId, marka: base?.marka, ad: gform.ad.value, tur: gform.tur.value, yogunluk: gform.yogunluk.value, icerik });
  if (!f) return;
  state.ozelGubreler = [...state.ozelGubreler.filter((o) => o.id !== f.id), f];
  if (!tank().gubreler.some((g) => g.id === f.id)) tank().gubreler.push({ id: f.id, ana: null });
  changed(true);
});

$('#btnGubreSil').addEventListener('click', () => {
  state.ozelGubreler = state.ozelGubreler.filter((o) => o.id !== editingId);
  if (!db.ferts.some((f) => f.id === editingId)) for (const tk of state.tanklar) tk.gubreler = tk.gubreler.filter((g) => g.id !== editingId);
  dialog.close('cancel');
  changed(true);
});
$('#btnSatir').addEventListener('click', () => addRow());
$('#btnElleGubre').addEventListener('click', () => openEditor(null));

// ---------- Form ve akvaryum listesi ----------
function onInput(e) {
  const p = e.target.dataset?.path;
  if (!p) return;
  const inp = e.target;
  const v = inp.type === 'checkbox' ? inp.checked : inp.type === 'number' ? (inp.value === '' ? null : Number(inp.value)) : inp.value;
  setPath(tank(), p, v);
  if (p === 'ad') renderTankSelect();
  changed();
}
$('#form').addEventListener('input', onInput);
$('#bitkiAra').addEventListener('input', renderPlants);
$('#gubreAra').addEventListener('input', renderFerts);
$('#tankSec').addEventListener('change', (e) => { state.seciliId = e.target.value; save(); renderAll(); });
$('#btnYeni').addEventListener('click', () => {
  const x = newTank();
  state.tanklar.push(x);
  state.seciliId = x.id;
  save();
  renderAll();
});
$('#btnSil').addEventListener('click', () => {
  if (state.tanklar.length < 2 || !confirm(t('silOnay', { ad: tank().ad }))) return;
  state.tanklar = state.tanklar.filter((x) => x.id !== state.seciliId);
  state.seciliId = state.tanklar[0].id;
  save();
  renderAll();
});

// ---------- Dışa / içe aktarma ----------
$('#btnDisa').addEventListener('click', () => {
  const data = { uygulama: 'akvaryum-gubre', surum: 1, tarih: new Date().toISOString(), tanklar: state.tanklar, ozelGubreler: state.ozelGubreler };
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  el('a', { href: url, download: `akvaryum-gubre-${new Date().toISOString().slice(0, 10)}.json` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
$('#dosyaIce').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (data?.uygulama !== 'akvaryum-gubre' || !Array.isArray(data.tanklar) || !data.tanklar.length) throw new Error();
    if (!confirm(t('iceAktarOnay', { n: data.tanklar.length }))) return;
    state = normalizeState(data);
    save();
    renderAll();
  } catch {
    alert(t('iceAktarHata'));
  }
});

// ---------- Başlat ----------
async function start() {
  applyI18n();
  const get = (u) => fetch(u).then((r) => { if (!r.ok) throw new Error(u); return r.json(); });
  try {
    const [m, f, p] = await Promise.all([get('data/methods.json'), get('data/fertilizers.json'), get('data/plants.json')]);
    // Mağaza kataloğu isteğe bağlı: yoksa veya bozuksa sadece elle düzenlenmiş listeler kullanılır.
    const k = await get('data/magaza-katalogu.json').catch(() => null);
    db.methods = m;
    db.ferts = [...f.gubreler, ...(k?.gubreler || [])];
    db.plants = [...p.bitkiler, ...(k?.bitkiler || [])];
    db.fiyat = k?.fiyatlar || {};
    if (k?.fiyatTarihi) $('#fiyatNot').textContent = t('fiyatNot', { t: k.fiyatTarihi });
    if (k?.olusturma) $('#katalogNot').textContent = t('katalogNot', { t: k.olusturma });
    if (migrateSelections(state.tanklar, allFerts())) save();
  } catch (err) {
    $('#sonuc').textContent = 'Veri dosyaları yüklenemedi: ' + err.message;
    return;
  }
  renderAll();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}
start();
