# Sonraki sürüm listesi

MVP'de bilerek yapılmayanlar:

1. Sunucu (backend)
2. Kullanıcı hesabı / giriş, cihazlar arası eşitleme
3. Gübre içeriğini internetten otomatik bulma (aşağıdaki mimari not)
4. Yapay zekâ önerileri
5. İngilizce arayüz ve dil seçici (metinler zaten `lang/` altında ayrı)
6. Test sonucu günlüğü (haftalık NO3/PO4 ölçümlerini kaydedip dozu ona göre düzeltme)
7. Mikro elementlerin (Mn, Zn, B, Mo) ayrı ayrı hesaplanması
8. Kök tableti dozu hesabı
9. Hatırlatma bildirimleri (dozlama günü)

## Mimari not: "Gübre içeriğini internetten bul"

Akış:
1. Kullanıcı ürün adını yazar.
2. Uygulama **kendi sunucumuza** istek atar (ör. Cloudflare Worker).
3. Sunucu arama/sayfa okuma API'sini çağırır, üretici sayfasını bulur, değerleri çıkarır.
4. Uygulama kaynak sayfanın bağlantısını ve bulunan değerleri **yan yana** gösterir. Her değerin sayfadaki yeri belirtilir.
5. Kullanıcı değerleri kontrol edip **"Onaylıyorum"** demeden hiçbir şey kaydedilmez. Kaydedilen kayıt `dogrulandi: false`, `kaynak: <url>` ile kullanıcının cihazına yazılır.

Güvenlik kuralları:
- API anahtarı **yalnızca sunucuda** (ortam değişkeni / secret) durur. Tarayıcı koduna, depoya veya JSON dosyalarına **asla** konmaz.
- Sunucu sadece bu tek işi yapar; istek başına sınır (rate limit) konur ki anahtar kötüye kullanılmasın.
- Sunucu kullanıcı verisi saklamaz; sadece ürün adını alır, sonucu döner.
- Uygulama sunucuya ulaşamazsa bu özellik gizlenir; geri kalan her şey çevrimdışı çalışmaya devam eder.
