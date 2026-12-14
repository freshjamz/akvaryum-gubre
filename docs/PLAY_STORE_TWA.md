# Play Store'a TWA ile çıkmak için gerekenler

TWA (Trusted Web Activity — Güvenilir Web Etkinliği): web uygulamasını adres çubuğu olmadan, tam ekran gösteren küçük bir Android "kabuk" uygulaması. Uygulamanın içeriği yine web sitesinden gelir; web sitesini güncelleyince Play'deki uygulama da güncellenmiş olur.

> Bu bir yapılacaklar listesidir; hiçbiri yapılmadı. Kural ve ücretler değişebilir: başlamadan önce Google Play Console yardım sayfalarından kontrol edin. **[doğrulanmadı]** işaretli maddeleri özellikle kontrol edin.

## 1. Web tarafı

- [ ] **Kendi alan adı veya kullanıcı sitesi.** TWA, sitenin kök dizininde `/.well-known/assetlinks.json` dosyası ister. `kullanici.github.io/akvaryum-gubre/` gibi bir alt klasörde bu dosya köke konamaz. Seçenekler:
  - kendi alan adı (ör. `gubrehesabi.com`, yıllık ücretli) ve GitHub Pages / Cloudflare Pages'e bağlamak, **veya**
  - depoyu `kullanici.github.io` adıyla (kullanıcı sitesi) açmak.
- [ ] `assetlinks.json` dosyası: Android uygulamasının paket adı (ör. `com.adiniz.gubrehesabi`) ve imza anahtarının SHA-256 parmak izi.
- [ ] Lighthouse (Chrome geliştirici araçları) PWA kontrolü temiz olmalı: manifest, service worker, HTTPS, 512 px simge. Bu projede hepsi var.
- [ ] Maskelenebilir (maskable) simgenin güvenli alana sığdığını kontrol edin (https://maskable.app). Şu anki simge test edilmedi.
- [ ] **Gizlilik politikası sayfası** (Play zorunlu tutuyor, veri toplamasanız bile). İçerik kısa olabilir: "Veri toplanmaz; veriler yalnızca cihazda saklanır."

## 2. Android paketi

- [ ] Araç seçimi: **PWABuilder** (https://www.pwabuilder.com — tarayıcıdan, en kolayı) veya **Bubblewrap** (Google'ın komut satırı aracı; JDK ve Android SDK ister).
- [ ] Paket adı (package name) seçin. Sonradan **değiştirilemez**.
- [ ] İmza anahtarı (keystore) oluşturun ve **güvenli yedekleyin**. Kaybolursa güncelleme yayınlayamazsınız. Şifresini kimseyle paylaşmayın, depoya koymayın.
- [ ] Play App Signing (Google'ın imzalaması) açık olacak. Bu durumda `assetlinks.json`'a Play Console'daki **uygulama imzalama anahtarının** SHA-256 değeri yazılır (sadece kendi yükleme anahtarınızınki değil).
- [ ] Hedef API seviyesi (targetSdkVersion): Play'in o yılki asgari şartını karşılamalı.
- [ ] Çıktı: `.aab` dosyası (Android App Bundle).

## 3. Google Play Console

- [ ] Geliştirici hesabı: tek seferlik kayıt ücreti (25 ABD doları **[doğrulanmadı — güncel ücreti kontrol edin]**) ve kimlik doğrulama.
- [ ] Yeni kişisel hesaplarda üretime çıkmadan önce kapalı test şartı: en az 12 test kullanıcısı, 14 gün **[doğrulanmadı — kural değişmiş olabilir]**. Arkadaşlarınız test kullanıcısı olabilir.
- [ ] Mağaza kaydı: uygulama adı, kısa açıklama (80 karakter), uzun açıklama, 512×512 simge, 1024×500 öne çıkan görsel, en az 2 telefon ekran görüntüsü.
- [ ] İçerik derecelendirme anketi.
- [ ] Hedef kitle ve içerik (çocuklara yönelik değil).
- [ ] Veri güvenliği (Data safety) formu: GoatCounter sayfa görüntüleme sayar (Uygulama etkinliği → sayfa görüntüleme, analiz amaçlı, kimlikle ilişkilendirilmez). Başka veri toplanmaz, paylaşılmaz.
- [ ] Reklam beyanı: reklam yok.
- [ ] Uygulama açıklamasına uyarı: "Bu bir başlangıç tahminidir; bitki tepkisine ve test sonuçlarına göre ayarlayın."

## 4. Sonrası

- [ ] Web sitesini güncelleyince Play uygulaması da güncellenir (`sw.js` önbellek numarasını artırmayı unutmayın).
- [ ] Android kabuğunu sadece paket ayarları değişince (simge, ad, hedef API) yeniden yüklemek gerekir.
- [ ] Marka adları (Tropica, Seachem, ADA…) yalnızca ürün tanımlamak için kullanılıyor; mağaza simgesi ve adında marka logosu/adı kullanmayın.
