# Akvaryum Gübre Hesabı

Bitkili akvaryumlar için gübre dozu hesaplayan, kurulabilir web uygulaması (PWA: telefona uygulama gibi eklenebilen web sitesi).

- Sunucu yok, hesap/giriş yok. Veriler sadece tarayıcıda (localStorage) saklanır.
- İnternet bağlantısı olmadan da çalışır (ilk açılıştan sonra).
- Hiçbir harici kütüphane kullanmaz. Reklam ve gizli anahtar yoktur. Tek dış betik: GoatCounter ziyaret sayacı (çerezsiz, kişisel veri tutmaz, panel herkese kapalı).
- Hesap yöntemi ve kaynaklar: [docs/HESAP_MODELI.md](docs/HESAP_MODELI.md)
- Sonraki sürüm planı: [docs/SONRAKI_SURUM.md](docs/SONRAKI_SURUM.md)
- Test senaryoları: [docs/TEST_SENARYOLARI.md](docs/TEST_SENARYOLARI.md)
- Play Store (TWA) için gerekenler: [docs/PLAY_STORE_TWA.md](docs/PLAY_STORE_TWA.md)

> Bu bir başlangıç tahminidir; bitki tepkisine ve test sonuçlarına göre ayarlayın.

## Klasör yapısı

| Yol | İçerik |
|---|---|
| `index.html` | Sayfa iskeleti |
| `css/style.css` | Görünüm |
| `js/units.js` | **Bütün birim dönüşümleri** (N→NO3, K2O→K, %→mg/ml …) |
| `js/calc.js` | Doz hesabı (formüller HESAP_MODELI.md ile aynı) |
| `js/app.js` | Ekran, kayıt, dışa/içe aktarma |
| `lang/tr.js` | Türkçe metinler |
| `data/fertilizers.json` | Gübre veritabanı |
| `data/plants.json` | Bitki veritabanı |
| `data/methods.json` | Yöntem hedefleri (EI, PPS-Pro, Lean, Low-tech) |
| `sw.js`, `manifest.webmanifest`, `icons/` | Çevrimdışı çalışma ve "ana ekrana ekle" |
| `tests/` | Otomatik testler |

## Kurulum (bir kez)

1. [Node.js](https://nodejs.org) indirip kurun (LTS sürümü yeterli). Sadece test ve yerel çalıştırma için gerekir; uygulamanın kendisi Node istemez.
2. Bu klasörü bilgisayarınıza alın.

## Çalıştırma (bilgisayarda deneme)

1. Klasörde bir terminal (komut satırı) açın.
2. `npm start` yazın. (İlk seferde küçük bir yerel sunucu programı `serve` indirilir.)
3. Tarayıcıda `http://localhost:8080` adresini açın.

Not: `index.html` dosyasına çift tıklayarak açmak **çalışmaz**; tarayıcılar güvenlik nedeniyle dosyadan veri (JSON) okumaya izin vermez.

## Testleri çalıştırma

```
npm test
```

## Yayınlama (GitHub Pages, ücretsiz)

Program kurmanız gerekmez; her şey tarayıcıdan yapılır. Derleme (build) adımı yoktur.

### İlk yayın

1. https://github.com adresinde ücretsiz bir hesap açın ve giriş yapın.
2. Sağ üstteki **+** düğmesine, sonra **New repository** (yeni depo) seçeneğine tıklayın.
3. **Repository name** kutusuna `akvaryum-gubre` yazın.
4. **Public** (herkese açık) seçili kalsın. Ücretsiz hesapta Pages yalnızca herkese açık depolarda çalışır. Depoda gizli bilgi yoktur; kullanıcıların akvaryum verileri depoya gitmez, kendi telefonlarında kalır.
5. **Create repository** (depoyu oluştur) düğmesine tıklayın.
6. Açılan sayfada **uploading an existing file** (var olan dosyayı yükle) bağlantısına tıklayın.
7. Bilgisayarınızda `AkvaryumGubre` klasörünü açın. İçindeki **bütün dosya ve klasörleri** (`index.html`, `css`, `js`, `data`, `lang`, `icons`, `docs`, `tests`, `sw.js`, `manifest.webmanifest`, `package.json`, `README.md`) seçip tarayıcıdaki kutuya sürükleyin. Klasörün kendisini değil, **içindekileri** sürükleyin.
8. Yükleme bitince sayfanın altındaki **Commit changes** (değişiklikleri kaydet) düğmesine tıklayın.
9. Deponun üstündeki **Settings** (ayarlar) sekmesine, sonra soldaki **Pages** bölümüne gidin.
10. **Source** altında **Deploy from a branch** seçin. **Branch** kısmında `main` ve `/ (root)` seçip **Save** (kaydet) düğmesine tıklayın.
11. 1–3 dakika bekleyip sayfayı yenileyin. Üstte adres görünür: `https://KULLANICI-ADINIZ.github.io/akvaryum-gubre/`
12. Bu adresi açıp uygulamanın çalıştığını kontrol edin. Arkadaşlarınıza bu adresi gönderin.

### Telefona uygulama gibi ekleme

- **Android (Chrome):** Adresi açın → sağ üst **⋮** menü → **Uygulamayı yükle** veya **Ana ekrana ekle**.
- **iPhone (Safari):** Adresi açın → alttaki **Paylaş** düğmesi → **Ana Ekrana Ekle**.

### Güncelleme yayınlama

1. Değiştirdiğiniz dosyalar hazır olunca `sw.js` dosyasını açın. `const CACHE = 'akvaryum-gubre-v1';` satırındaki numarayı bir artırın (`v2`, `v3`…). **Bunu unutursanız** kullanıcılar eski sürümü görmeye devam eder.
2. `npm test` ile testleri çalıştırın. Hepsi başarılı olmalı.
3. GitHub'da depoya gidin → **Add file** → **Upload files** → değişen dosyaları sürükleyin (aynı adlı dosyalar üzerine yazılır) → **Commit changes**.
4. 1–3 dakika sonra yeni sürüm yayındadır. Kullanıcılar uygulamayı bir kez kapatıp açınca yeni sürüme geçer.

### Neden GitHub Pages?

Ücretsiz, hesap kurulumu kolay, HTTPS (güvenli bağlantı) otomatik. Cloudflare Pages ve Netlify de olur; ama Play Store'a çıkarken kendi alan adı (domain) gerekecek, o aşamada üçü de alan adı bağlamayı destekliyor (bkz. [docs/PLAY_STORE_TWA.md](docs/PLAY_STORE_TWA.md)).

## Gübre veritabanını güncelleme

Kod değiştirmeden `data/fertilizers.json` dosyasını düzenleyin. Her gübre bir satır bloğudur:

```json
{ "id": "marka-urun", "marka": "Marka", "ad": "Ürün adı", "tur": "sivi", "yogunluk": 1.05,
  "icerik": [ { "besin": "N", "deger": 1.2, "birim": "%" }, { "besin": "K2O", "deger": 2.0, "birim": "%" } ],
  "kaynak": "https://uretici-sitesi/urun", "dogrulama_tarihi": "2026-12-07", "dogrulandi": true,
  "not": "isteğe bağlı açıklama" }
```

| Alan | Anlamı |
|---|---|
| `id` | Benzersiz, değişmeyen kısa ad. Kullanıcıların kayıtları buna bağlıdır; **sonradan değiştirmeyin.** |
| `tur` | `sivi` (doz ml) veya `toz` (doz gram) |
| `yogunluk` | g/ml. Sadece sıvıda ve `%` birimde gerekir. Bilinmiyorsa `null` (1.0 varsayılır, uyarı çıkar). |
| `icerik[].besin` | **Etikette nasıl yazıyorsa öyle:** `N` veya `NO3`, `P` / `PO4` / `P2O5`, `K` / `K2O`, `Fe`, `Mg` / `MgO`, `Ca` / `CaO`, `Cu`. Dönüşümü uygulama yapar. |
| `icerik[].birim` | `%` (ağırlıkça), `mg/ml`, `g/L` veya `mg/L` |
| `kaynak` | Değerin alındığı sayfa (tercihen üreticinin sayfası) |
| `dogrulandi` | Değer üreticinin kendi belgesiyle karşılaştırıldıysa `true`, değilse `false` (ekranda "doğrulanmadı" görünür) |
| `dogrulama_tarihi` | Son kontrol tarihi (YYYY-AA-GG) ya da `null` |

Sonra:
1. `npm test` çalıştırın; şema testi hatalı kaydı yakalar.
2. `sw.js` içindeki önbellek numarasını artırıp yayınlayın.

Bitkiler (`data/plants.json`) ve yöntem hedefleri (`data/methods.json`) aynı şekilde düzenlenir.

## Mağaza kataloğu (Akvared, Atakan Petshop, Malawi İzmir, Çikletist Petshop)

`data/magaza-katalogu.json` dosyası **otomatik üretilir**; elle düzenlemeyin.

- Betik `scripts/katalog.mjs` iki mağazanın herkese açık sitemap dosyalarını (ürün adresleri listesi) okur. Ürün sayfalarını açmaz. Akvared'in robots.txt kuralı gereği istekler arasında 30 saniye bekler, bu yüzden bir çalışma yaklaşık 3 dakika sürer.
- Bitkiler ürün adresindeki cins adından (Rotala, Cryptocoryne…) tanınır. Büyüme, ışık ve beslenme bilgisi `data/cinsler.json` tablosundan **tahmini** gelir; ekranda "özellik tahmini" etiketi görünür.
- Gübreler ürün adresindeki kelimelerden tanınır. **Mağazalar gübre içeriği yayımlamıyor.** İçerikler `data/fertilizers.json` dosyasında, kaynağıyla birlikte elle tutulur. Bir kayıttaki `eslesme` listesi, katalogdaki aynı ürünlerin yerine o kaydın kullanılmasını sağlar.
- Mağaza sitesi değişirse betik o mağazayı atlar ve hatayı yazar; eski katalog bozulmaz.

Elle çalıştırma:

```
npm run katalog
npm test
```

Fiyatlar: betik her gübre için ürün sayfasını açıp fiyatı ve stok durumunu okur (Atakan Petshop, Malawi İzmir ve Çikletist Petshop'un hepsi; ürün bunlarda yoksa Akvared). Akvared sayfa başına 30 sn beklemeyi istediği için çalışma uzun sürebilir. Fiyat adımını atlamak için `FIYAT=0 node scripts/katalog.mjs`.

Otomatik çalıştırma: depo GitHub'a yüklendiyse `.github/workflows/katalog.yml` her ayın 1'inde betiği çalıştırır. Değişiklik varsa kataloğu ve `sw.js` önbellek numarasını kendisi günceller. Açmak için GitHub'da deponun **Actions** sekmesine girip iş akışlarını etkinleştirin. Elle tetiklemek için: **Actions → Mağaza kataloğu → Run workflow**.

Yeni bir gübrenin içeriğini eklemek için: üreticinin sayfasından değerleri `data/fertilizers.json` dosyasına yazın, `kaynak` alanına sayfa adresini koyun ve `eslesme` listesine katalogdaki ürün anahtarını ekleyin. Anahtar, katalogdaki `id` değerinin başındaki `m-` atılmış hâlidir.

## İngilizce ekleme

`lang/tr.js` dosyasını `lang/en.js` olarak kopyalayıp metinleri çevirin; `js/app.js` ilk satırındaki içe aktarmayı dil seçimine bağlayın (bu sürümde dil seçici yok).
