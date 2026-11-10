// Günlük üretim (GitHub Actions bunu çalıştırır).
//   npm run daily -- --slot ad      → bugünün reklamı
//   npm run daily -- --slot fact    → bugünün dini bilgi videosu
//   npm run daily                   → ikisi de
// Aynı gün için başarılı bir kayıt varsa yeniden üretmez.
import { getRecord } from "./lib/db";
import { todayTR } from "./lib/paths";
import { produce } from "./lib/pipeline";
import { loadSettings } from "./lib/settings";

const s = loadSettings();
const i = process.argv.indexOf("--slot");
const only = i >= 0 ? process.argv[i + 1] : undefined;
const date = todayTR(s.timezone);

const main = async () => {
  let failed = 0;
  for (const slot of s.slots.filter((x) => !only || x.id === only)) {
    const id = `${date}-${slot.id}`;
    const prev = getRecord(id);
    if (prev && prev.status !== "failed") {
      console.log(`= ${id} zaten var (${prev.status}), atlandı.`);
      continue;
    }
    const r = await produce({ kind: slot.kind, date, slot: slot.id });
    if (r.status === "failed") failed++;
    console.log(`${r.status === "failed" ? "✗" : "✓"} ${id}: ${r.status}`);
  }
  // Başarısız video asla paylaşılmaz; hata koduyla çık ki GitHub bildirim göndersin
  if (failed) process.exit(1);
};
main();
