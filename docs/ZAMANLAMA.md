# Güvenilir zamanlama: cron-job.org

GitHub'ın kendi zamanlayıcısı ücretsiz hesaplarda işleri geciktirebiliyor ya da hiç çalıştırmayabiliyor. Bu yüzden her gün GitHub'a "videoyu üret ve paylaş" komutunu, dakikası dakikasına çalışan ücretsiz **cron-job.org** gönderir. GitHub'daki zamanlamalar yedek olarak kalır; video zaten üretildiyse ikinci tetikleme hiçbir şey yapmaz.

## 1. GitHub'da tek izinli bir anahtar oluştur (2 dk)

1. <https://github.com/settings/personal-access-tokens/new> adresini aç.
2. **Token name:** `cron-job`
3. **Expiration:** "No expiration" seçilemiyorsa en uzun süreyi seç (1 yıl). Süre dolunca yenilemek gerekir.
4. **Repository access:** *Only select repositories* → **sebat-reels**
5. **Permissions → Repository permissions → Actions:** **Read and write**. Başka izin verme.
6. **Generate token** → `github_pat_...` ile başlayan anahtarı kopyala. Bu anahtar yalnızca bir kez gösterilir.

Bu anahtar sadece bu depodaki iş akışlarını başlatabilir. Kod, ayar veya şifrelere erişemez.

## 2. cron-job.org'da iki görev oluştur (5 dk)

<https://cron-job.org> → ücretsiz hesap aç → **Create cronjob**. İki görev oluşturulacak.

| Alan | Reklam görevi | Dini video görevi |
|---|---|---|
| Title | Sebat reklam | Sebat dini |
| URL | `https://api.github.com/repos/mert55331/sebat-reels/actions/workflows/daily-reels.yml/dispatches` | aynı |
| Execution schedule | Every day, **11:45** | Every day, **19:45** |
| Time zone | Europe/Istanbul | Europe/Istanbul |

Her iki görevde **Advanced** sekmesinde şu ayarları yap:

- **Request method:** `POST`
- **Headers** (3 satır):
  - `Authorization` → `Bearer github_pat_...` (1. adımdaki anahtar)
  - `Accept` → `application/vnd.github+json`
  - `X-GitHub-Api-Version` → `2022-11-28`
- **Request body:**
  - Reklam görevinde: `{"ref":"main","inputs":{"slot":"ad"}}`
  - Dini video görevinde: `{"ref":"main","inputs":{"slot":"fact"}}`

**Kaydet.** Görev sayfasındaki **Test run** düğmesiyle denediğinde yanıt **204** olmalı. Bu, işin GitHub'da başladığını gösterir.

## Ne olur?

- 11:45'te reklam üretilir ve 12:30'da paylaşılır.
- 19:45'te dini video üretilir ve 20:30'da paylaşılır.
- Aynı gün ikinci kez tetiklenirse hiçbir şey yapılmaz; aynı video iki kez paylaşılmaz.
