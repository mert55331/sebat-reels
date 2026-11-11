# Sebat — Otomatik Instagram Reels Sistemi

Her gün iki video üretir:

| Saat (TR) | Video | Süre |
|---|---|---|
| 12:30 | **A — Sebat reklamı:** her gün farklı açı ve hook, gerçek uygulama ekranları, CTA | 20–25 sn |
| 20:30 | **B — Dini bilgi:** yalnızca kodla ve kaynakla doğrulanmış bilgiler | 20–35 sn |

Saatleri `config/settings.json` dosyasından değiştirebilirsin. Bunlar garanti edilmiş "en iyi saatler" değil, başlangıç önerisidir.

> **Şu an paylaşım KAPALI** (`publishing.enabled: false`) ve **onay gerekli** (`requireApproval: true`). Hiçbir video sen onaylamadan Instagram'a gitmez.

## Akış

```
senaryo (Claude) ─► içerik kontrolü ─► editör denetimi (2. Claude çağrısı)
   └─► seslendirme (ElevenLabs, kelime zamanlı) ─► render (Remotion, 1080×1920 H.264/AAC)
         └─► kalite kontrolü ─► onay bekliyor ─► (onay) ─► Instagram (resmî API) ─► kayıt
```

- **Ayet metinleri yapay zekâya yazdırılmaz.** Her zaman Tanzil metninden (`data/quran/`) alınır.
- **Dini bilgi** yalnızca `content/facts.json` içinde şu üç şartı taşıyan kayıtlardan üretilir:
  - `status: "verified"`
  - `presentable: true`
  - `sourcesReviewed: true`
- **Kontrolü geçemeyen video asla paylaşılmaz.** Kayıt `failed` olur ve GitHub iş akışı hata verir. GitHub sana e-posta gönderir.

## Komutlar

```bash
npm run make -- --kind ad              # yeni reklam (Claude senaryo yazar)
npm run make -- --kind fact            # yeni dini bilgi videosu
npm run make -- --kind ad --script content/scripts/ilk-reklam-66-gun.json   # elle yazılmış senaryodan
npm run daily                          # bugünün iki videosu (GitHub Actions bunu çalıştırır)
npm run approve -- 2026-11-10-ad       # onayla
npm run approve -- 2026-11-10-ad --reject "neden"   # reddet
npm run publish:due                    # saati gelmiş onaylı videoları paylaş
npm run verify:quran                   # Kur'an sayımlarını yeniden doğrula
npm run qc -- output/2026-11-10/2026-11-10-ad.mp4   # bir videoyu yeniden kontrol et
npm run ig:check                       # Instagram bağlantı testi (paylaşmaz)
npm run studio                         # Remotion Studio'da son videoyu önizle
```

Çıktılar `output/<tarih>/` altına yazılır:

- `<kimlik>.mp4`
- `<kimlik>-rapor.md`: kontrol sonuçları, senaryo, açıklama
- `<kimlik>-kareler/`: her sahneden bir kare

## Klasörler

| Yol | Ne |
|---|---|
| `config/settings.json` | Saatler, paylaşım açık/kapalı, onay, ses, model, süreler |
| `content/db.json` | İçerik veritabanı. Her video için tarih, kategori, konu, hook, senaryo, kaynaklar, dosya, açıklama, hashtag, durumlar, Instagram kimliği ve hatalar |
| `content/facts.json` | Doğrulanmış dini bilgi bankası (durum: verified / interpretive / disputed) |
| `content/ad-angles.json` | Reklam açıları, ürün gerçekleri, yasaklar |
| `content/scripts/` | Elle yazılmış senaryolar (ilk iki video) |
| `src/` | Remotion video şablonları (sahneler, altyazı, ses miksi) |
| `scripts/` | Üretim, kontrol, paylaşım komutları |
| `data/quran/` | Tanzil Kur'an metni (alquran.cloud üzerinden) |
| `data/verification/` | Her bilginin kod doğrulama sonucu |
| `.github/workflows/` | Günlük zamanlama, onay ve yeniden deneme iş akışları |
| `docs/INSTAGRAM.md` | Instagram API kurulumu |

## Dini bilgi doğrulama

1. Sayısal iddialar `scripts/verify-quran.ts` ile Tanzil metni üzerinde **kodla yeniden sayılır**. Örnekler: en uzun ayet, Meryem adının 34 kez geçmesi, 114 besmele, 29 mukattaa suresi.
2. Her bilgi şöyle sınıflandırılır:
   - **verified:** doğrulanmış bilgi
   - **interpretive:** yoruma bağlı örüntü
   - **disputed:** tartışmalı iddia

   Örnek: "gün kelimesi 365 kez geçer" iddiası bizim sayımımızda **348** çıktı. Bu yüzden `disputed` olarak işaretlendi ve **kullanılmıyor**. "19 sistemi" de aynı şekilde tartışmalı.
3. Kaynaklar elle incelenmeden (`sourcesReviewed: true`) bilgi videoya giremez.
4. Senaryo yazıldıktan sonra ikinci bir Claude çağrısı senaryoyu bilgi kaydıyla karşılaştırır ve kayıtta olmayan bir iddia varsa reddeder.

**Yeni bilgi eklemek için:** `content/facts.json`'a `status: "pending"` ile ekle, mümkünse bir `checks` sayımı tanımla, sonra `npm run verify:quran` çalıştır. Kaynakları okuduktan sonra `status: "verified"` ve `sourcesReviewed: true` yap.

## Otomatik kalite kontrolleri

| Kontrol | Nasıl |
|---|---|
| Video açılıyor mu, süre, çözünürlük, H.264/AAC/yuv420p | ffprobe |
| Ses var mı, seviye | loudnorm ölçümü (hedef −18…−9 LUFS) |
| Siyah/boş kare, donmuş görüntü | Tüm kareler küçültülüp parlaklık ve fark analizi |
| Seslendirme anlaşılır mı | Konuşma hızı (kelime/sn) ve kelime hizalaması |
| Altyazı senkronu | Her kelimenin zamanı var mı |
| Yazı taşması | Her ekran yazısı için karakter sınırı ve yazı boyutunu otomatik küçültme |
| CTA görünüyor mu | Son sahne CTA mı |
| Gerçek dışı vaat | Yasaklı ifade listesi + editör denetimi |
| Dini bilgi doğrulandı mı | Bilgi bankası durumu + kod doğrulaması + kaynak incelemesi |
| Tekrar | Son 30 günün hook'larıyla benzerlik, aynı açı/bilgi kontrolü |

Otomatik testler görsel ve işitsel kalitenin tamamını ölçemez. Bu yüzden ilk videolar senin onayından geçer: `requireApproval: true`.

## Günlük çalışma (bilgisayar kapalıyken)

**Ana tetikleyici: cron-job.org** (ücretsiz) her gün 11:45 ve 19:45'te iş akışını başlatır; GitHub'ın kendi zamanlaması güvenilmez olduğu için yalnızca yedektir. Kurulum ve anahtar yenileme: docs/ZAMANLAMA.md (GitHub anahtarının süresi ~1 yıl sonra dolar).

GitHub Actions (`.github/workflows/`):

- **`daily-reels.yml`:** 12:00 TR'de reklamı, 20:00 TR'de dini bilgiyi üretir. MP4 ve raporu `reels-<tarih>` adlı GitHub Release'e yükler. Paylaşım açıksa ve onay gerekmiyorsa saatinde paylaşır.
- **`approve.yml`:** "Onayla ve Paylas". GitHub web veya mobil uygulamadan kimliği yazıp çalıştırırsın.
- **`publish-due.yml`:** 3 saatte bir, saatinde paylaşılamamış onaylı videoları yeniden dener.

GitHub zamanlanmış işleri yoğun saatlerde gecikmeli başlatabilir. Bu yüzden üretim, paylaşım saatinden 30 dk önce başlar.

## Otomatik paylaşımı açmak

Önce ilk videoları izleyip onayla. Ardından:

1. `docs/INSTAGRAM.md` adımlarını tamamla ve `npm run ig:check` ile test et.
2. `config/settings.json` → `"publishing": { "enabled": true, ... }`
3. Videoları bir süre onayla. Sistemin çıktısına güvendiğinde onay olmadan paylaşmak için `"requireApproval": false` yap. **Bu son adım tamamen senin kararın.**

## Maliyet (tahmini, aylık)

| Servis | Kullanım | Ücret |
|---|---|---|
| GitHub Actions | Özel depoda ayda 2.000 dk ücretsiz. Bu sistem ~1.000–1.300 dk kullanır. | Ücretsiz kotada. Herkese açık depoda tamamen ücretsiz. |
| ElevenLabs | Günde ~1.200 karakter seslendirme ≈ ayda ~40 bin karakter | Mevcut planın kotasından düşer. Müzik bir kez üretildi. |
| Claude API (`claude-opus-5-5`) | Günde 4 çağrı (2 senaryo + 2 denetim) | Yaklaşık 0,3–0,6 $/gün ≈ 10–18 $/ay. `config/settings.json → writer.model` ile değiştirilebilir. |
| Instagram API | — | Ücretsiz |

Ücretli bir bulut sunucusu kullanılmıyor. Render GitHub'ın Linux makinesinde yapılıyor.
