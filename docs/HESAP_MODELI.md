# Hesap Modeli — Bitkili Akvaryum Gübre Dozu

Sürüm: 0.1 (taslak) · Tarih: 2026-12-07

Bu belge, uygulamanın dozu **nasıl** hesapladığını anlatır. Amaç: bir akvaryumcu hesap makinesiyle her sonucu elle kontrol edebilsin.

> **Önemli:** Bütün hedef değerler topluluk (hobi) kaynaklarından gelir. Bilimsel olarak kesinleşmiş "doğru doz" yoktur. Kaynaklar birbirini tutmadığında bu belgede **[doğrulanmadı]** etiketi vardır. Uygulama bu değerleri "başlangıç tahmini" olarak sunar.

---

## 1. Benzer araçlar (kısa inceleme)

| Araç | Ne yapıyor | Eksikleri (bizim açımızdan) | Lisans / kopya durumu |
|---|---|---|---|
| **Rotala Butterfly Nutrient Calculator** (rotalabutterfly.com) | Hacim + gübre seçilir, bir dozun kaç ppm eklediğini gösterir. EI, PPS-Pro, "EI low light" gibi hazır hedefler var. Çok sayıda ticari gübre ve DIY tuz. | Sonuç **tek doz** başına; haftalık toplamı kullanıcı kendisi hesaplıyor (forumlarda sık karışıklık). Işık/CO2/bitki yoğunluğundan doz önermiyor. Musluk suyunu hesaba katmıyor. Karides/bakır uyarısı yok. Türkçe yok. | Açık kaynak lisansı bulamadım. **Kod ve veri kopyalanmayacak.** Sadece fikir düzeyinde inceleme. |
| **IFC — Interactive Fertilizer Calculator** (eskiden calc.petalphile.com) | DIY tuzlar için "x gram şu kadar ppm yapar" hesabı, grafikler. | Ticari gübre verisi eski (eski ppm etiketleri; ör. APT ürünlerinde Rotala ile çelişiyor). Arayüz eski, mobil zayıf. | GitHub'da ilişkili bir depo var ("yet-another-nutrient-calculator"), lisansını **doğrulayamadım**. Kopyalanmayacak. |
| **Zorfox** | Bu adla bir gübre hesaplayıcı **bulamadım.** Adın farklı yazımı olabilir. | — | — |
| Diğerleri (Aquasabi Nutrient Calculator, JBL ProScape, Aquifarm, FertCalc iOS) | Çoğu tek markaya bağlı (JBL) ya da sadece EI/Lean ön ayarı. | Marka bağımlı; musluk suyu, canlı uyarısı, çoklu akvaryum yok. | Kopyalanmayacak. |

**Bizim farkımız:** (1) Haftalık toplam ve takvim doğrudan gösterilir, (2) musluk suyu başlangıç değeri olarak kullanılır, (3) ışık/CO2/bitki yoğunluğuna göre hedef seçilir, (4) karides–bakır ve düşük ışık–yüksek doz uyarıları, (5) Türkçe, çevrimdışı çalışır.

---

## 2. Birimler ve dönüşümler

### 2.1 ppm nedir
Akvaryumda **1 ppm = 1 mg/L** (1 litre suda 1 miligram madde) kabul edilir.

### 2.2 Element ↔ bileşik dönüşümü
Etiketler bazen element (N, P, K), bazen bileşik/iyon (NO3, PO4, K2O) yazar. Uygulama içeride **her zaman** şunları kullanır: **NO3, PO4, K, Fe, Mg, Ca**. Dönüşüm katsayıları atom ağırlıklarından hesaplanır (IUPAC değerleri: N 14.007, O 15.999, P 30.974, K 39.098, H 1.008, S 32.06, Mg 24.305, Ca 40.078, Fe 55.845):

| Etiketteki | İçeride | Çarpan | Hesap |
|---|---|---|---|
| N (azot) | NO3 | × 4.427 | 62.004 / 14.007 |
| P (fosfor) | PO4 | × 3.066 | 94.971 / 30.974 |
| P2O5 | PO4 | × 1.338 | (2 × 94.971) / 141.943 |
| K2O | K | × 0.830 | (2 × 39.098) / 94.195 |
| MgO | Mg | × 0.603 | 24.305 / 40.304 |
| CaO | Ca | × 0.715 | 40.078 / 56.077 |

Bütün dönüşümler kodda **tek bir dosyada** olur ve her biri için otomatik test yazılır.

### 2.3 DIY tuzların içeriği (molekül ağırlığından)

**2026-12-11:** DIY tuzlar (KNO3, KH2PO4, K2SO4, MgSO4, CaSO4, CSM+B, Fe-DTPA, Fe-EDTA) kullanıcı isteğiyle gübre listesinden ve öneriden kaldırıldı. Kayıtları yalnızca hesap motoru testleri için `tests/fixtures/diy-tuzlar.json` dosyasında duruyor. Seçili olanlar açılışta seçimden düşer; kullanıcı aynı id ile kendi kaydını eklediyse o kalır. Tuz isteyen kullanıcı "+ Elle gübre ekle" ile kendisi ekleyebilir.

| Tuz | Ne verir (ağırlıkça %) |
|---|---|
| KNO3 (potasyum nitrat) | NO3 %61.3, K %38.7 |
| KH2PO4 (monopotasyum fosfat) | PO4 %69.8, K %28.7 |
| K2SO4 (potasyum sülfat) | K %44.9 |
| MgSO4·7H2O (Epsom tuzu, magnezyum sülfat) | Mg %9.9 |
| CaSO4·2H2O (alçı taşı) | Ca %23.3 |
| CSM+B (Plantex) | Fe %6.53, Mn %1.87, Zn %0.4, **Cu %0.09**, B %1.18, Mo %0.05 **[doğrulanmadı — üretici belgesiyle kontrol edilecek]** |
| Fe-DTPA | Fe ~%11 **[ürüne göre değişir, doğrulanmadı]** |
| Fe-EDTA | Fe ~%13 **[ürüne göre değişir, doğrulanmadı]** |

Not: Tuzların suyu (hidrat) hesaba katılır. Örneğin susuz MgSO4 ile MgSO4·7H2O aynı değildir; veritabanında hangisi olduğu yazılır.

### 2.4 Sıvı gübrede "1 ml kaç mg besin verir"
Etiket iki şekilde yazılabilir:

- **ağırlık/hacim (w/v), g/L veya mg/ml:** `mg_per_ml = değer` (g/L = mg/ml)
- **ağırlıkça yüzde (w/w, %):** `mg_per_ml = yüzde / 100 × yoğunluk(g/ml) × 1000`

Yoğunluk bilinmiyorsa **1.0 g/ml** varsayılır ve sonuçta "yoğunluk varsayıldı" uyarısı gösterilir.

Toz/tuz için: `mg_per_g = yüzde / 100 × 1000`.

---

## 3. Temel formüller

Kısaltmalar:
- `V` = net su hacmi (L). Bilinmiyorsa `V = brüt × 0.80` (kullanıcı %80–85 arasında değiştirebilir).
- `w` = haftalık su değişimi oranı (ör. %50 → 0.5)
- `T` = musluk suyundaki değer (ppm), girilmezse 0
- `c` = gübrenin 1 ml (veya 1 g) başına verdiği besin (mg)

### 3.1 Bir dozun eklediği ppm
```
eklenen_ppm = doz (ml veya g) × c / V
```
Örnek: 100 L'ye, 1 ml'de 10 mg NO3 veren gübreden 5 ml → 5 × 10 / 100 = **0.5 ppm NO3**.

### 3.2 Musluk suyunun haftalık katkısı
Her hafta suyun `w` kadarı, içinde `T` ppm olan musluk suyuyla değişir. Uzun vadede bu, haftada `w × T` ppm eklemekle aynı etkiyi yapar.
```
musluk_katkısı = w × T
```

### 3.3 Gereken haftalık gübre (her besin için)
```
gereken_haftalık_ppm = max(0, hedef_haftalık_ppm − musluk_katkısı)
```

### 3.4 Birikim tahmini (bitki hiç tüketmezse en kötü durum)
Haftalık `D` ppm eklenip her hafta `w` oranında su değişirse, su değişiminden hemen önceki seviye zamanla şuna yaklaşır:
```
en_yüksek_seviye ≈ T + D / w
```
Örnek (Tom Barr'ın EI açıklamasıyla aynı): `D = 10`, `w = 0.5`, `T = 0` → **20 ppm**. `w = 0.9` → ~11 ppm.
Bu bir **üst sınırdır**; bitkiler tükettiği için gerçek değer daha düşüktür. Uygulama bunu "test edince bundan yüksek görmemelisiniz" bilgisi olarak gösterir.

### 3.5 Hedefin aralık içindeki yeri
Her yöntemin bir **alt–üst** aralığı vardır. Hedef nokta, bitki yükü puanına göre seçilir:
```
yük = (yoğunluk_puanı + büyüme_puanı) / 2 × ışık_katsayısı      // en çok 1; ışık katsayısı: 3.6b
yoğunluk: az = 0, orta = 0.5, sık = 1
büyüme:   seçili bitkilerin ortalaması (yavaş = 0, orta = 0.5, hızlı = 1); bitki seçilmediyse 0.5
hedef = alt + yük × (üst − alt)
```
**[doğrulanmadı]** Bu ağırlıklandırma bizim basit varsayımımızdır, bir kaynaktan gelmez.

### 3.6 Bitkinin ışık ihtiyacı (2026-12-11)
Bitki, akvaryumun ışığından daha fazlasını istiyorsa (ışık: düşük < orta < yüksek) yavaş büyür ve az besin tüketir:
```
etkin büyüme = büyüme_puanı − 0.5 × (bitkinin ışığı − akvaryumun ışığı)   // en az 0; fark yoksa veya ışık fazlaysa düşüş yok
```
Örnek: hızlı (1) + yüksek ışık isteyen Rotala 'H'ra', orta ışıkta 0.5, düşük ışıkta 0 sayılır. Bu bitkiler için "ışık yetersiz" uyarısı çıkar.
**[doğrulanmadı]** Basamak başına 0.5 bizim seçimimizdir.

### 3.6b Işık şiddeti ve süresi (2026-12-30)
Işık azaldıkça bitki daha az besin tüketir. Bitki yükü günlük ışık miktarıyla çarpılır:
```
ışık_katsayısı = (PAR / 45) × (günlük saat / 8)      // orta ışık, 8 saat = 1
```
- PAR girilmediyse seviyenin temsilî değeri kullanılır: düşük 20, orta 45, yüksek 80. Süre boşsa 8 saat sayılır.
- PPS-Pro'nun hedefleri zaten ışığa göre ayrıdır; orada yalnızca süre kısmı (saat / 8) kullanılır.
- Hedef yöntemin aralığından çıkmaz. Yük 0 ise (seyrek ve yavaş bitkiler) hedef zaten alt sınırdadır, ışıkla değişmez.
- **[doğrulanmadı]** Doğrusal ilişki ve temsilî PAR değerleri bizim seçimimizdir.

### 3.7 Bitkiye özel besin ihtiyacı (2026-12-11)
Her besinin hedefi, seçili bitkilerin ortalama çarpanıyla çarpılır:
```
çarpan(besin) = Σ bitki_çarpanı / bitki_sayısı      // çarpanı olmayan bitki 1 sayılır
hedef = hedef × çarpan
```
- Bitki kaydında `ihtiyac: { besin: çarpan }` varsa o kullanılır (şu an hiçbir kayıtta yok; alan hazır).
- Yoksa: `kirmizi: true` olan bitki, ışığı yetiyorsa ve düşük ışık bitkisi değilse Fe için **1.5** sayılır. Örnek: 4 bitkiden 2'si kırmızıysa Fe hedefi × 1.25.
- Işığı yetmeyen kırmızı bitki renklenmez; ek demir verilmez.
- Düşük ışık bitkilerinin (Bucephalandra, Cryptocoryne gibi) kırmızısı genetiktir; ek demir verilmez.
- Kırmızı türler: `data/plants.json` içinde elle işaretli (22 tür). Mağaza kataloğunda adındaki renk/tür kelimesinden tahmin edilir (`scripts/katalog.mjs` → `kirmiziMi`; "green" geçen adlar hariç).
- **[doğrulanmadı]** 1.5 kat bizim seçimimizdir. Hobi kaynaklarında kırmızı bitkiler için demirin aralığın üstünde verilmesi ve yüksek ışık önerilir; sayısal bir değer bulamadım.

---

## 4. Yöntemler ve haftalık hedefler

Bütün değerler **haftada eklenecek ppm**'dir (tankta ölçülen seviye değil). Kaynaklar bazen "tank seviyesi", bazen "haftalık ekleme" yazıyor; bu karışıklık nedeniyle Lean ve Low-tech değerleri **[doğrulanmadı]**.

### 4.1 EI — Estimative Index (Tahmini İndeks), Tom Barr
- **Ne zaman:** Basınçlı CO2 + orta/yüksek ışık + çok bitki.
- **Mantık:** Bilerek fazla gübre ver, haftada **%50** su değişimiyle fazlayı sıfırla. Test kiti gerekmez.
- **Takvim:** Pzt/Çar/Cum makro (NO3, PO4, K, Mg), Sal/Per/Cmt mikro (Fe ve iz elementler), Pazar su değişimi.

| Besin | Haftalık (ppm) | Kaynak / not |
|---|---|---|
| NO3 | 20 – 30 | Rotala EI ön ayarı 7.5 × 3 = 22.5 (UKAPS forumu aktarımı); Barr örnekleri |
| PO4 | 3 – 6 | **[doğrulanmadı]** kaynaklar "1–3" diyor ama doz başına mı haftalık mı belirsiz |
| K | 20 – 30 | Rotala EI ön ayarı (forum aktarımı) |
| Fe | 0.3 – 0.6 | **[doğrulanmadı]** Rotala doz başı ~0.1 × 3; bir rehber 0.5 |
| Mg | 5 – 15 | **[doğrulanmadı]** Rotala doz başı 5 (forum aktarımı) |
| Ca | 10 – 30 | **[doğrulanmadı]** çoğunlukla musluk suyundan gelir |

### 4.2 PPS-Pro — Perpetual Preservation System (Edward)
- **Ne zaman:** CO2'li veya likit karbonlu, test ederek ince ayar yapmak isteyen.
- **Mantık:** Bitkinin tükettiği kadarını **her gün** az az ver.
- **Temel doz (Edward'ın sitesi):** 40 L'ye günde 1 ml makro + 0.5 ml mikro ≈ günde NO3 1, PO4 0.1, K 1.33, Mg 0.1, Fe 0.05 ppm. Düşük ışıkta yarısı, yüksek ışıkta iki katı.

| Besin | Düşük ışık | Orta ışık | Yüksek ışık |
|---|---|---|---|
| NO3 | 3.5 | 7 | 14 |
| PO4 | 0.35 | 0.7 | 1.4 |
| K | 4.7 | 9.3 | 18.6 |
| Mg | 0.35 | 0.7 | 1.4 |
| Fe | 0.18 | 0.35 | 0.7 **[doğrulanmadı — Edward Fe seviyesini sonradan değiştirmiş]** |
| Ca | musluk suyundan | | |

Haftalık = günlük × 7. Aralık yerine ışığa göre tek değer kullanılır; bitki yükü ±%25 oynatır **[doğrulanmadı, bizim varsayımımız]**.

### 4.2b High-tech (tüplü CO2, hazır gübreyle orta yoğunluk) — 2026-12-12
- **Ne zaman:** Basınçlı CO2 + orta/yüksek ışık; EI kadar bol gübre ve %50 su değişimi istemeyen, ticari (hazır) gübre kullanan.
- **Takvim:** Haftada 3 kez (Pzt/Çar/Cum), Pazar su değişimi.
- **Otomatik öneride seçilmez;** kullanıcı yöntem listesinden seçer. Otomatik öneri basınçlı CO2'de EI/PPS-Pro olarak kalır.

| Besin | Haftalık (ppm) | Not |
|---|---|---|
| NO3 | 10 – 20 | **[doğrulanmadı]** EI (20–30) ile PPS-Pro yüksek ışık (10.5–17.5) arası |
| PO4 | 1 – 2 | **[doğrulanmadı]** aynı mantık |
| K | 10 – 20 | **[doğrulanmadı]** |
| Fe | 0.1 – 0.3 | **[doğrulanmadı]** |
| Mg | 2 – 5 | **[doğrulanmadı]** |
| Ca | musluk suyundan | |

Bu aralıklar tek bir kaynaktan değil, EI ve PPS-Pro arasında bir orta nokta olarak seçildi.

### 4.3 Lean dosing (Az gübreleme)
- **Ne zaman:** Likit karbon veya hafif CO2; yosun riskini düşük tutmak isteyen.
- **Takvim:** Günlük veya haftada 3 kez.

| Besin | Haftalık (ppm) | Kaynak / not |
|---|---|---|
| NO3 | 5 – 10 | Gensou, Aquasabi (bu değerler **tank seviyesi** olarak verilmiş) **[doğrulanmadı]** |
| PO4 | 0.5 – 1 | aynı |
| K | 5 – 10 | aynı (Aquifarm 10–15 diyor) |
| Fe | 0.05 – 0.1 | aynı (Aquifarm 0.15–0.2 diyor — çelişki) |
| Mg | 1 – 3 | **[doğrulanmadı]** |
| Ca | musluk suyundan | |

### 4.4 Low-tech (Düşük teknoloji, ADA tarzı, CO2 yok)
- **Ne zaman:** CO2 yok, düşük ışık, yavaş bitkiler (Anubias, yosun, eğrelti, Cryptocoryne).
- **Takvim:** Haftada 1 kez, su değişiminden sonra.
- **Mantık:** Çoğu besin toprak (aqua soil), balık atığı ve musluk suyundan gelir. Gübre az verilir.

| Besin | Haftalık (ppm) | Not |
|---|---|---|
| NO3 | 2 – 5 | **[doğrulanmadı]** — kabaca EI'nin 1/5–1/6'sı |
| PO4 | 0.2 – 0.5 | **[doğrulanmadı]** |
| K | 3 – 8 | **[doğrulanmadı]** |
| Fe | 0.05 – 0.1 | **[doğrulanmadı]** |
| Mg | 0.5 – 2 | **[doğrulanmadı]** |
| Ca | musluk suyundan | |

Kaynak notu: 2HR Aquarist tablosu ADA/lean için haftalık NO3 1.5–6 ppm veriyor. Tom Barr'ın "non-CO2 method" yazısının orijinaline **ulaşamadım**.

### 4.5 Yöntem önerisi (kullanıcı değiştirebilir)
| CO2 | Işık | Önerilen yöntem |
|---|---|---|
| Yok | düşük / orta | Low-tech |
| Yok | yüksek | Low-tech + "yosun riski: ışığı azaltın" uyarısı |
| Likit karbon | herhangi | Lean (yüksek ışıkta PPS-Pro) |
| Basınçlı | düşük | PPS-Pro |
| Basınçlı | orta / yüksek | EI |

Işık PAR ile girilirse: `< 30` düşük, `30–60` orta, `> 60` yüksek (substrat seviyesinde µmol/m²/s) **[doğrulanmadı — yaygın hobi sınıflandırması]**.

---

## 5. Gübre dozunu çözme (birden fazla gübre)

Her gübrenin dozu bir **ana besine** göre bulunur. Kullanıcı ana besini kendisi seçebilir ("Dozu şu besine göre ayarla").

**Elle doz (2026-12-22):** Kullanıcı bir gübrenin haftalık dozunu (ml veya g) kendisi girebilir. Bu doz aynen kullanılır, ana besin hesabı yapılmaz ve sonuçta "elle girildi" etiketi görünür. Elle dozlu gübreler önce eklenir; diğer gübreler kalan eksiği tamamlar. Elle doz hedefi aşarsa tabloda "fazla" görünür, doz kısılmaz. Gübre önerisinde "Elimdeki gübreleri koru" seçiliyse elle doz da korunur. Elle dozlu gübrenin altında mağazalardaki her boyun kaç hafta yettiği yazar (boy / haftalık doz, aşağı yuvarlanır); boy bilinmiyorsa 100 ml veya 100 g için hesaplanır.

**Sıralama:** Gübreler şu sırayla işlenir (içerdikleri besinlerden ilkine göre): **PO4 → NO3 → Fe → Mg → Ca → K**. K en sonda; çünkü KNO3 ve KH2PO4 zaten K verir, K2SO4 sadece eksik K'yı tamamlar.

**Varsayılan ana besin (2026-12-07 değişikliği):** Kullanıcı seçmediyse, gübrenin içerdiği ve yöntemde hedefi olan besinler arasından **hedefine en küçük dozla ulaşan** (sınırlayan) besin seçilir. Böylece varsayılan dozda **hiçbir besin hedefini aşmaz**; diğerleri "eksik" görünebilir.

**İstisna (2026-12-11):** K, Ca ve Mg fazlası bitkiye ve yosuna zararsızdır; gübrede NO3, PO4 veya Fe gibi başka hedefli besin varsa bu üçü dozu sınırlamaz. Aksi hâlde musluk suyunda K yüksekken KNO3/KH2PO4 dozu 0'a düşüp NO3/PO4 hiç verilmiyordu.

**İstisna 2 (2026-12-11):** Musluk suyu bir besinin hedefini zaten karşılıyorsa (gereken 0), o besin dozu sınırlamaz. Aksi hâlde eser miktar N içeren bir gübre (ör. Seachem Flourish), musluk NO3'ü yüksek diye hiç verilmez ve Fe eksik kalırdı. **İstisna 3 (2026-12-12):** Önceki bir gübre bir besini zaten tamamladıysa, o besin de dozu kilitlemez; gübre kalan eksik besin için verilir. Örnek: Low Tech demiri tamamlayınca APT 1 (K2O %5,5, Fe %0,1) demire göre 0 ml değil, potasyuma göre dozlanır. Ancak tamamlanmış besin bu gübre yüzünden "uygun" bandını (hedefin 1.25 katı) geçmesin diye doz kısılır ve "doz sınırlandı" uyarısı çıkar. Kullanıcı ana besini kendisi seçtiyse sınır uygulanmaz.
Neden: Önceki kural "hem NO3 hem Fe içerende NO3'e göre dozla" idi. Creaqua Low Tech'te (N %0,16, Fe %0,2) bu kural, 288 L low-tech akvaryumda haftada 153 ml verdi; Fe hedefin 14 katına çıktı (üretici önerisi ~14 ml). Yeni kuralla doz ~10 ml oluyor.

Adımlar:
1. Gübreleri yukarıdaki sıraya diz.
2. Her gübre ve hedefi olan her besini `n` için:
   `kalan(n) = gereken_haftalık_ppm(n) − önceki gübrelerin n'den eklediği`
   `doz(n) = max(0, kalan(n)) × V / c(n)`
   Ana besin = kullanıcının seçtiği, yoksa `doz(n)` değeri en küçük olan besin. `haftalık_doz = doz(ana besin)`.
3. Bütün gübrelerin bütün besinlerden eklediğini topla.
4. Her besin için toplam eklenen ile hedefi karşılaştır:
   - `< hedef × 0.8` → **eksik**
   - `hedef × 0.8 … hedef × 1.25` → **uygun**
   - `> hedef × 1.25` → **fazla** **[doğrulanmadı — tolerans bizim seçimimiz]**
5. Haftalık dozu takvime böl: EI 3 doz, PPS-Pro 7 doz, Lean 3 doz, Low-tech 1 doz.
6. Dozu yuvarla: ml için 0.1 ml, gram için 0.01 g. Mutfak kaşığı karşılığı (çay kaşığı ≈ 5 ml) **gösterilmez**, çünkü tuzların hacim yoğunluğu farklıdır.

---

## 6. Uyarılar

| Durum | Uyarı |
|---|---|
| Gübre Cu (bakır) içeriyor ve karides/salyangoz var | "Bu gübre bakır içeriyor. Karides ve salyangozlar bakıra hassastır." Haftalık eklenen Cu ppm gösterilir. Güvenli sınır **[doğrulanmadı]**; sabit bir sayı verilmez. |
| Eklenen değer hedefin 2 katından fazla | "Hedefin çok üstünde" (kırmızı) |
| Birikim tahmini (3.4) NO3 > 60 veya PO4 > 12 veya Fe > 1.5 ppm | "Uzun vadede birikebilir; su değişimini artırın veya dozu azaltın" **[eşikler doğrulanmadı]** — EI'nin üst sınırı %50 su değişimiyle bu değerlere ulaşır; eşik, EI'yi doğru uygulayanı uyarmayacak şekilde seçildi. |
| Yüksek ışık + CO2 yok | "Yosun riski yüksek; ışığı azaltın veya CO2 ekleyin" **[doğrulanmadı]** |
| Ca/Mg eksik ve musluk Ca/Mg girilmemiş | "Ca/Mg çoğunlukla musluk suyundan gelir; değerleri girin" |
| Musluk GH < 3 °dH | "Kalsiyum ve magnezyum eklemeyi düşünün" **[doğrulanmadı]** |
| Damla testi sarı / basınçlı CO2'de mavi | CO2 çok yüksek (balık tehlikesi) / CO2 düşük |
| Günlük ışık > 10 saat | "Yosun riski artabilir" **[doğrulanmadı]** |
| Işık düşük ve yöntem EI seçilmiş, ya da CO2 yok ve haftalık NO3 > 10 | "Düşük ışıkta yüksek doz yosun riskini artırır" |
| Seçili bitkilerden biri kökten besleniyor | "Kök tableti önerilir" (bitki adlarıyla) |
| Yoğunluk bilinmiyor (1.0 varsayıldı) | "Gübre yoğunluğu varsayıldı, sonuç ±%10–30 sapabilir" |
| Veri "doğrulanmadı" etiketli | Gübre adının yanında etiket gösterilir |

Ekranda her zaman: **"Bu bir başlangıç tahminidir; bitki tepkisine ve test sonuçlarına göre ayarlayın."**

---

## 7. Elle kontrol örneği

60 L brüt, net bilinmiyor → `V = 48 L`. Haftalık %30 su değişimi. Musluk NO3 = 10 ppm. Low-tech, bitki yükü 0.5 → NO3 hedefi `2 + 0.5 × 3 = 3.5` ppm/hafta.
- Musluk katkısı = 0.3 × 10 = 3 ppm → gereken = 0.5 ppm/hafta.
- Gübre: 1 ml'de 5 mg NO3 → haftalık doz = 0.5 × 48 / 5 = **4.8 ml**, haftada 1 kez.
- Birikim tahmini (3.4, `D` = yalnızca gübrenin eklediği): 10 + 0.5 / 0.3 ≈ **11.7 ppm**. Uyarı eşiğinin (50) altında.

---

## 8. Kaynaklar

- Tom Barr, "The Estimative Index of Dosing" — https://barrreport.com/posts/400/ (sayfa içeriğini doğrudan okumadım, arama özetinden)
- Barr Report EI tartışması — https://barrreport.com/posts/16403/
- UKAPS, Rotala EI ön ayarı aktarımı — https://ukaps.org/forum/goto/post?id=502775
- ScapeCrunch, Rotala sonucu "doz başına" — https://scapecrunch.com/threads/how-much-apt3-should-i-dose.1762/
- Edward, PPS-Pro — https://www.sites.google.com/site/aquaticplantfertilizer/pps-pro
- Gensou, Lean dosing — https://gensou.sg/lean-dosing-method-planted-tank/
- Aquasabi, gübreleme III — https://www.aquasabi.com/aquascaping-wiki/nutrients/fertilizing-a-planted-aquarium-part-iii
- Aquasabi, Ca/Mg oranı — https://www.aquasabi.com/aquascaping-wiki/nutrients/the-corellation-between-calcium-and-magnesium
- 2HR Aquarist, ağır mı hafif mi — https://www.2hraquarist.com/blogs/fertilize-planted-tank/how-much-to-dose
- Aquifarm hesaplayıcı — https://aquifarm.com/fertilizer-dosing-calculator
- IFC ile ilişkili depo — https://github.com/flores/yet-another-nutrient-calculator (lisansı doğrulanmadı)

## Gübre önerisi (2026-12-11)

`recommendFerts` (js/calc.js) yalnızca `dogrulandi: true` ve içeriği dolu gübreleri aday alır. GH yükselticiler (Ca ≥ %1) yalnızca musluk GH'si 3'ün altındaysa adaydır.

1. Tüm tekli ve ikili setler, sonra en iyi 15 sete birer ürün eklenerek 3 ve 4 ürünlü setler `computePlan` ile hesaplanır (varsayılan ana besin kuralıyla).
2. Dozu 0 çıkan ürün içeren set atılır (o ürün gereksizdir). 100 L'ye haftada 60 ml (sıvı) veya 20 g (toz) üstü doz isteyen set de atılır [doğrulanmadı: sabit sınır].
   **2026-12-12:** Herhangi bir besini "fazla" veya "çok fazla" olan set de atılır (kullanıcı isteği: önerilerde yüksek değer olmasın). Tek istisna: musluk suyu o besini tek başına hedefin 1,25 katından fazla getiriyorsa (gübreyle düzelmez).
3. Puan: hedefi olan her besin için x = etkin / hedef; x < 0,8 ise x, 0,8–1,25 ise 1, 1,25–2 ise 0,4, daha fazlaysa −0,5. Ağırlıklar NO3, PO4, K, Fe 1; Mg 0,5; Ca 0,25. Karides/salyangoz varken bakır uyarısı −1, birikim uyarısı −0,5, ilk üründen sonraki her ürün −0,15.
4. İlk 3 set gösterilir; seçilmiş bir setle 2+ ürünü ortak olan set atlanır. Tek ürünlü en iyi set listede yoksa eklenir.

Öneri sıralaması fiyata bakmaz; son taramada hiçbir mağazada stokta olmayan veya hiç satılmayan gübre öneriye girmez, yerine stoktaki alternatifler denenir. Kullanıcının koruduğu ve kendi eklediği gübreler elenmez; fiyat verisi yüklenemezse hiçbir gübre elenmez. Puan ağırlıkları [doğrulanmadı]: deneyimle seçildi, kaynak yok.

### Elimdeki gübreyi koruyarak tamamlama (2026-12-11)

Akvaryumda seçili gübre varsa öneri bölümünde "Elimdeki gübreleri koru, eksikleri tamamla" kutusu çıkar (varsayılan açık).

- Seçili gübreler her sette kalır; doğrulanmamış olsalar da kullanılır ve doz üst sınırına takılmaz (şişe zaten elde).
- Ek ürünler yalnızca doğrulanmış gübrelerden seçilir; toplam en çok 4 ürün (sabit sayısı 2'yi geçerse yine en çok 2 ek ürün denenir).
- Elimdeki gübrenin ana besini, tek başına kullanıldığında hesaplanan ana besine sabitlenir. Sebep: Flourish gibi eser P içeren bir gübrenin varsayılan ana besini PO4 olabilir; fosfat gübresi eklenince dozu 0'a düşerdi.
- Ek ürün yüzünden elimdeki gübrenin dozu tek başına dozunun yarısının altına inerse o set önerilmez. **[doğrulanmadı]** %50 eşiği seçimdir, kaynağı yok.
- "Ek ürün gerekmiyor" seçeneği (yalnızca elimdeki gübreler) karşılaştırma için her zaman gösterilir.
- "Bu gübreleri ekle" onay sorar; seçili gübreler kalır, sabitlenen ana besinle kaydedilir.

### Fiyat ve şişe boyu (2026-12-13)

Fiyatlar `scripts/katalog.mjs` ile ürün sayfalarından okunur (Atakan Petshop, Malawi İzmir ve Çikletist Petshop'un hepsi; ürün bunlarda yoksa Akvared; öneride en uygun şişe bütün mağazaların boyları arasından seçilir) ve `data/magaza-katalogu.json` → `fiyatlar` alanına yazılır. Aylık iş akışı bunları da yeniler.

Öneride her gübre için şişe boyu haftalık doza göre seçilir:
- 26 hafta (6 ay) içinde bitecek boylar arasından ml (veya g) başına en ucuz olan.
- Hiçbir boy 26 haftada bitmiyorsa en küçük boy.
- Stokta olan boylar tercih edilir.
- **[doğrulanmadı]** 6 ay, açılmış sıvı gübre için genel bir varsayımdır; ürün bazında raf ömrü verisi yok.

Gösterilenler: seçilen boyun mağazası, boyu ve fiyatı (link o boya gider), "~N hafta yeter", aylık maliyet (haftalık doz × 30/7 × fiyat / boy). Seçenek altında alınacak şişelerin toplamı (elimdeki gübreler korunuyorsa yalnızca yeni ürünler) ve setin tahmini aylık maliyeti.
