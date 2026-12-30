# Elle doğrulanmış test senaryoları

Her senaryo `tests/scenarios.test.js` içinde otomatik çalışır. Aşağıdaki hesaplar hesap makinesiyle yapıldı; test, uygulamanın sonucunu bu değerlerle (±%0.5) karşılaştırır.

Kısaltmalar: V = net hacim, w = su değişimi oranı, yük = bitki yükü (HESAP_MODELI 3.5).

## Senaryo 1 — 60 L low-tech, Seachem Flourish, karidesli

Girdi: brüt 60 L (net boş), %30 su değişimi, düşük ışık, CO2 yok, Anubias + Cryptocoryne wendtii + Java eğreltisi, yoğunluk az, musluk NO3 10 ppm, GH 8, karides var.

1. V = 60 × 0.80 = **48 L**. Yöntem: CO2 yok → **Low-tech**.
2. Yük = (az 0 + yavaş büyüme ortalaması 0) / 2 = **0** → hedefler alt sınır: NO3 2, PO4 0.2, K 3, Fe 0.05, Mg 0.5.
3. Flourish 1 ml: Fe = 0.32 × 10 × 1.0 = 3.2 mg; K = 0.37 × 0.83015 × 10 = 3.0716 mg (K2O→K); yoğunluk bilinmiyor → 1.0 varsayıldı.
4. Ana besin Fe: haftalık doz = 0.05 × 48 / 3.2 = **0.75 ml**, Pazar günü (haftada 1).
5. Eklenen K = 0.75 × 3.0716 / 48 = **0.048 ppm**.
6. NO3: musluk katkısı = 0.3 × 10 = **3 ppm** > hedef 2 → durum **fazla** ; musluk hedefi zaten karşıladığı için NO3 dozu sınırlamaz, ana besin Fe olur. Flourish N %0,07 → gübreden NO3 = 0.75 × 0.7 × 4.427 / 48 = **0.048 ppm**.
7. Uyarılar: bakır (Flourish Cu içerir + karides), kök tableti (Cryptocoryne), yoğunluk varsayıldı. (Flourish 2026-12-11'de üretici etiketiyle doğrulandı; "doğrulanmadı" uyarısı yok.)

| | Beklenen | Uygulama |
|---|---|---|
| Flourish haftalık | 0.75 ml | 0.75 ml |
| Fe eklenen | 0.05 ppm | 0.05 ppm |
| K eklenen | 0.048 ppm | 0.048 ppm |

## Senaryo 2 — 120 L likit karbon, Lean, KNO3 + KH2PO4 + CSM+B

Girdi: brüt 120, net 100 L, %40 su değişimi, orta ışık (8 saat), likit karbon, Rotala rotundifolia + Hygrophila polysperma + Echinodorus, yoğunluk orta, musluk NO3 5, PO4 0, K 2.

1. Yöntem: likit + orta ışık → **Lean**. Yük = (0.5 + (1 + 1 + 0.5)/3) / 2 = **0.6667**.
2. Hedefler: NO3 5 + 0.6667 × 5 = **8.333**; PO4 **0.833**; K **8.333**; Fe **0.0833**; Mg **2.333**.
3. Musluk katkısı: NO3 0.4 × 5 = 2 → gereken **6.333**; K 0.4 × 2 = 0.8.
4. Sıra: KH2PO4 (PO4) → KNO3 (NO3) → CSM+B (Fe).
   - KH2PO4 = 0.8333 × 100 / 697.9 = **0.1194 g/hafta**; verdiği K = 0.1194 × 287.3 / 100 = 0.343 ppm
   - KNO3 = 6.333 × 100 / 613.3 = **1.0327 g/hafta** (Pzt/Çar/Cum, doz başı **0.344 g**); verdiği K = 3.993 ppm
   - CSM+B = 0.0833 × 100 / 65.3 = **0.1276 g/hafta**
5. Toplam K = 4.336 + musluk 0.8 = 5.136 → 5.136 / 8.333 = 0.62 → **eksik** (K2SO4 seçilmedi; doğru davranış).
6. Mg eksik (Mg kaynağı seçilmedi). Uyarı: kök tableti (Echinodorus). Bakır uyarısı yok (karides yok).

## Senaryo 3 — 288 L basınçlı CO2, EI, 5 DIY tuz, karidesli

Girdi: brüt 288 L (net boş), %50 su değişimi, orta ışık (8 saat), basınçlı CO2 (damla testi yeşil), bitki seçilmedi, yoğunluk sık, musluk boş, karides var.

1. V = 288 × 0.8 = **230.4 L**. Yöntem: **EI**. Yük = (1 + 0.5) / 2 = **0.75**.
2. Hedefler: NO3 **27.5**, PO4 **5.25**, K **27.5**, Fe **0.525**, Mg **12.5**, Ca 25.
3. Sıra ve dozlar (haftalık):
   - KH2PO4 = 5.25 × 230.4 / 697.9 = **1.7332 g** → K 2.161 ppm
   - KNO3 = 27.5 × 230.4 / 613.3 = **10.331 g** → K 17.339 ppm
   - CSM+B = 0.525 × 230.4 / 65.3 = **1.8524 g** → Cu 0.00724 ppm
   - CSM+B Mg %1,4 → 1.8524 × 14 / 230.4 = 0.1126 ppm Mg
   - MgSO4·7H2O = (12.5 − 0.1126) × 230.4 / 98.6 = **28.946 g**
   - K2SO4 = (27.5 − 2.161 − 17.339) × 230.4 / 448.8 = **4.1067 g**
4. Takvim: makrolar Pzt/Çar/Cum, CSM+B Sal/Per/Cmt, Pazar su değişimi.
5. NO3, PO4, K, Fe, Mg **uygun**; Ca **eksik** (Ca kaynağı yok).
6. Birikim NO3 = 27.5 / 0.5 = **55 ppm** (< 60 sınır, uyarı yok). Bakır uyarısı var (CSM+B + karides).

## Son çalıştırma

`npm test` — 2026-12-30: **82 test, 82 başarılı, 0 başarısız, 0 atlandı.** (+5: `tests/katalog.test.js`, mağaza kataloğu sınıflandırması ve şeması)

| Dosya | Ne test ediyor |
|---|---|
| `tests/units.test.js` (24) | Birim dönüşümleri, DIY tuz yüzdeleri (`tests/fixtures/diy-tuzlar.json`), gübre veritabanı şeması |
| `tests/calc.test.js` (23) | Formüller, sıralı çözüm, musluk katkısı, birikim, uyarılar |
| `tests/scenarios.test.js` (3) | Yukarıdaki üç senaryo |
| `tests/data.test.js` (3) | Bitki ve yöntem veritabanlarının geçerliliği |
