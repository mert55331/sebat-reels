# Instagram bağlantısı (Meta'nın resmî API'si)

Bu sistem yalnızca **Meta'nın resmî Instagram Graph API'sini** kullanır. Kullanıcı adı ve şifre hiçbir yere yazılmaz, tarayıcı botu yoktur.

## Gereksinimler

1. **Instagram hesabı profesyonel olmalı:** Instagram → Ayarlar → Hesap türü ve araçlar → *Profesyonel hesaba geç*. İşletme (Business) ya da İçerik üreticisi (Creator) seçilebilir.
2. **Bir Facebook Sayfasına bağlı olmalı:** Instagram → Ayarlar → *Hesaplar Merkezi* veya Facebook Sayfası → Ayarlar → *Bağlı hesaplar* → Instagram.

## Önerilen kurulum: Facebook Login for Business (`graph.facebook.com`)

Bu yolda MP4 doğrudan Meta'ya yüklenir (resumable upload). Videoyu herkese açık bir sunucuda barındırmak gerekmez.

1. <https://developers.facebook.com> → **Uygulamalarım → Uygulama oluştur** → tür: **İşletme (Business)**.
2. Uygulamaya **Instagram** ürününü ekle → *API setup with Facebook login*.
3. Gerekli izinler:
   - `instagram_basic`
   - `instagram_content_publish`
   - `pages_read_engagement`
   - `pages_show_list`

   Uygulamada yönetici rolün olduğu sürece kendi hesabın için uygulama incelemesi gerekmez.
4. **Kalıcı erişim anahtarı (önerilen):** business.facebook.com → İşletme ayarları → **Sistem kullanıcıları** → yeni sistem kullanıcısı (Admin).
   - Bu kullanıcıya Facebook Sayfasını ve uygulamayı ata.
   - *Token oluştur* → yukarıdaki izinleri seç → süresi **Hiçbir zaman** olan token'ı kopyala.
   - Daha kolay ama geçici yol: Graph API Explorer'dan alınan uzun ömürlü kullanıcı token'ı **60 günde** sona erer. O zaman yenilemek gerekir.
5. **Instagram kullanıcı kimliği (`IG_USER_ID`):** Graph API Explorer'da sırayla şunları çalıştır:
   - `GET /me/accounts` → Sayfa kimliğini al.
   - `GET /{sayfa-kimliği}?fields=instagram_business_account` → dönen `id`, `IG_USER_ID` değeridir.

## Anahtarları güvenli şekilde ekleme

Anahtarlar **asla** koda, GitHub deposuna veya bir web sayfasına yazılmaz.

- **Bilgisayarda:** `reels-automation/.env` dosyasına ekle. Bu dosya `.gitignore`'da olduğu için GitHub'a gitmez.
  ```
  IG_USER_ID=1784...
  IG_ACCESS_TOKEN=EAAG...
  ```
- **GitHub'da:** Depo → *Settings → Secrets and variables → Actions*.
  - **Secrets:** `IG_USER_ID`, `IG_ACCESS_TOKEN`, `ELEVENLABS_API_KEY`, `ANTHROPIC_API_KEY`
  - **Variables** (isteğe bağlı): `IG_API_HOST=graph.facebook.com`, `IG_GRAPH_VERSION=v23.0`

## Bağlantıyı test et (hiçbir şey paylaşmaz)

```bash
npm run ig:check
```

Hesap türünü (`BUSINESS` veya `MEDIA_CREATOR`) ve 24 saatlik paylaşım kotasını gösterir. Meta, API ile 24 saatte en fazla 100 paylaşıma izin verir.

## Alternatif: Instagram Login (`graph.instagram.com`)

Facebook Sayfası olmadan da çalışır. Ancak Meta bu yolda yalnızca **herkese açık bir video adresi** kabul eder, doğrudan dosya yüklemez. Bunun için:

- `IG_API_HOST=graph.instagram.com` yap.
- `VIDEO_PUBLIC_URL_BASE` olarak videoların yükleneceği herkese açık bir klasör tanımla (ör. Cloudflare R2 veya S3). Bu ek bir servis gerektirir.

İzinler: `instagram_business_basic`, `instagram_business_content_publish`.

## Paylaşım akışı (sistemin yaptığı)

1. `POST /{ig-user-id}/media` (`media_type=REELS`, `upload_type=resumable`, `caption`) ile container oluşturulur.
2. MP4, `https://rupload.facebook.com/ig-api-upload/{sürüm}/{container}` adresine yüklenir.
3. `GET /{container}?fields=status_code` ile durum `FINISHED` olana kadar beklenir.
4. `POST /{ig-user-id}/media_publish` ile yayınlanır.
5. Gönderi kimliği ve bağlantısı `content/db.json`'a kaydedilir.

Geçici hatalarda (hız sınırı, 5xx) otomatik olarak yeniden denenir. Yarım kalan bir denemede container zaten yayınlanmışsa video **ikinci kez paylaşılmaz**.
