// Onaylanmış ve paylaşım saati gelmiş videoları Instagram'a gönderir.
//   npm run publish:due                 → saati gelen tüm onaylı kayıtlar
//   npm run publish:due -- --id 2026-11-10-ad --now   → belirli kayıt, saati beklemeden
// Aynı video iki kez paylaşılmaz: yayınlanmış kayıtlar atlanır, yarım kalan denemede container durumu kontrol edilir.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { addError, DbRecord, loadDb, upsert } from "./lib/db";
import { containerStatus, IgError, igConfig, publishReel } from "./lib/instagram";
import { P } from "./lib/paths";
import { loadSettings } from "./lib/settings";

const s = loadSettings();
const arg = (k: string) => {
  const i = process.argv.indexOf(`--${k}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
};
const onlyId = arg("id");
const now = process.argv.includes("--now");
// --wait 45 → saati henüz gelmemiş onaylı kayıtlar için en fazla 45 dk bekle
const waitMax = Number(arg("wait") ?? 0);

// Türkiye saatiyle "YYYY-MM-DD HH:MM"
const nowTR = () => {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: s.timezone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date());
  const g = (t: string) => p.find((x) => x.type === t)?.value ?? "00";
  return `${g("year")}-${g("month")}-${g("day")} ${g("hour") === "24" ? "00" : g("hour")}:${g("minute")}`;
};
const dueAt = (r: DbRecord) => `${r.date} ${s.slots.find((x) => x.id === r.slot)?.publishAt ?? "12:00"}`;

const fullCaption = (r: DbRecord) => {
  const tags = r.hashtags.join(" ");
  const text = `${r.caption}\n\n${tags}`;
  return text.length > 2200 ? text.slice(0, 2190) : text;
};

const main = async () => {
  if (!s.publishing.enabled && !process.argv.includes("--force-enabled")) {
    console.log("Paylaşım kapalı (config/settings.json → publishing.enabled=false). Hiçbir şey gönderilmedi.");
    return;
  }
  if (!process.env.IG_USER_ID || !process.env.IG_ACCESS_TOKEN) {
    console.log("::warning::Instagram bağlantısı yok (IG_USER_ID / IG_ACCESS_TOKEN). Videolar hazır, bağlantı kurulunca paylaşılacak.");
    return;
  }
  const t = nowTR();
  const due = loadDb().records.filter(
    (r) =>
      (onlyId ? r.id === onlyId : true) &&
      (r.status === "approved" || r.status === "publish_failed" || r.status === "publishing") &&
      (r.publish?.attempts ?? 0) < s.publishing.maxAttempts &&
      (now || dueAt(r) <= t) &&
      !r.publish?.mediaId,
  );
  if (!due.length) console.log(`Paylaşılacak kayıt yok (${t}).`);
  let failed = 0;
  for (const r of due) {
    if (r.qc?.passed !== true) {
      console.log(`✗ ${r.id}: kalite kontrolünü geçmemiş, paylaşılmaz.`);
      continue;
    }
    if (s.publishing.requireApproval && !r.approval) {
      console.log(`✗ ${r.id}: onay yok, paylaşılmaz.`);
      continue;
    }
    const file = join(P.root, r.videoFile ?? "");
    if (!r.videoFile || !existsSync(file)) {
      console.log(`✗ ${r.id}: video dosyası bulunamadı (${r.videoFile}).`);
      failed++;
      continue;
    }
    if (r.publish?.containerId) {
      const st = await containerStatus(r.publish.containerId).catch(() => "UNKNOWN");
      if (st === "PUBLISHED") {
        r.status = "published";
        r.publish.lastError = "Önceki denemede yayınlanmış (container PUBLISHED); tekrar paylaşılmadı.";
        upsert(r);
        console.log(`= ${r.id} zaten yayınlanmış, atlandı.`);
        continue;
      }
    }
    r.status = "publishing";
    r.publish = { ...r.publish, attempts: (r.publish?.attempts ?? 0) + 1 };
    upsert(r);
    for (let k = 0; k < 3; k++) {
      try {
        const out = await publishReel(file, fullCaption(r), (st) => {
          r.publish = { ...r.publish!, containerId: st.containerId ?? r.publish?.containerId };
          upsert(r);
          console.log(`  ${r.id} ${st.step}`);
        }, igConfig());
        r.publish = { ...r.publish!, ...out, lastError: undefined };
        r.status = "published";
        upsert(r);
        console.log(`✓ ${r.id} yayınlandı: ${out.permalink}`);
        break;
      } catch (e) {
        const retry = e instanceof IgError && e.retryable && k < 2;
        // Yetki/erişim hatası (Meta engeli, geçersiz token): videonun suçu değil, deneme hakkı tüketilmez
        const authError = /code (190|200|10)\)|OAuthException|API access blocked/.test(e instanceof Error ? e.message : String(e));
        if (authError && r.publish) r.publish.attempts = Math.max(0, (r.publish.attempts ?? 1) - 1);
        addError(r, "publish", e);
        r.publish = { ...r.publish!, lastError: e instanceof Error ? e.message : String(e) };
        r.status = "publish_failed";
        upsert(r);
        console.log(`✗ ${r.id}: ${r.publish.lastError}${retry ? " — tekrar denenecek" : ""}`);
        if (!retry) {
          failed++;
          break;
        }
        await new Promise((res) => setTimeout(res, 60_000 * (k + 1)));
      }
    }
  }
  if (failed) process.exit(1);
};
// Paylaşım saati yakında olan onaylı kayıt varsa saatine kadar bekle
const waitUntilDue = async () => {
  if (!waitMax || now || !s.publishing.enabled) return;
  const toMin = (x: string) => {
    const [d, hm] = x.split(" ");
    const [h, m] = hm.split(":").map(Number);
    return Date.parse(`${d}T00:00:00Z`) / 60000 + h * 60 + m;
  };
  const t0 = toMin(nowTR());
  const pending = loadDb()
    .records.filter((r) => (onlyId ? r.id === onlyId : true) && r.status === "approved" && !r.publish?.mediaId)
    .map((r) => toMin(dueAt(r)) - t0)
    .filter((d) => d > 0 && d <= waitMax);
  if (!pending.length) return;
  const wait = Math.max(...pending);
  console.log(`Paylaşım saatine ${wait} dk var, bekleniyor...`);
  await new Promise((r) => setTimeout(r, wait * 60_000 + 15_000));
};
waitUntilDue().then(main);
