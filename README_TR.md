# Little English Academy — hızlı Android test APK'sı

Bu küçük proje, mevcut HTTPS uygulamasını Android WebView içinde açan bir test kabuğudur. Uygulama içeriğini yerel olarak paketlemez; internet bağlantısı gerektirir ve Cloudflare adresindeki güncel siteyi gösterir. ZIP'in kendisi APK değildir.

## GitHub üzerinden APK üretme
1. GitHub'da yeni **Private** repository oluştur: `little-english-academy-apk`.
2. Bu ZIP'i aç ve içindeki tüm dosyaları (özellikle `.github/workflows/android-apk.yml`) repository'nin köküne yükle.
3. `Actions` sekmesine gir. `Build Little English Academy APK` iş akışını aç ve `Run workflow` düğmesine bas.
4. İşlem yeşil tikle biterse sayfanın altındaki `Artifacts` bölümünden `Little-English-Academy-debug-APK` dosyasını indir.
5. Artifact ZIP'ini açıp `app-debug.apk` dosyasını Android telefona gönder.

Bu debug APK yalnızca test içindir; Google Play'e doğrudan gönderilmez. Site içeriği internete bağlıdır. Mikrofon/ses özellikleri Android WebView ve cihaza göre değişebilir. Play Store sürümü için daha sonra yerel içerik paketi, imzalı AAB, gizlilik ve çocuk güvenliği kontrolleri gerekir.
