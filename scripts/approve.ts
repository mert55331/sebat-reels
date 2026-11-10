// Videoyu onayla: npm run approve -- 2026-11-10-ad [--reject "neden"]
import { getRecord, upsert } from "./lib/db";

const id = process.argv[2];
const r = id ? getRecord(id) : undefined;
if (!r) {
  console.error(`Kayıt bulunamadı: ${id}`);
  process.exit(1);
}
const ri = process.argv.indexOf("--reject");
if (ri >= 0) {
  r.status = "failed";
  r.errors.push({ at: new Date().toISOString(), step: "approval", message: `Reddedildi: ${process.argv[ri + 1] ?? ""}` });
  upsert(r);
  console.log(`✗ ${id} reddedildi, paylaşılmayacak.`);
} else {
  if (r.status !== "awaiting_approval" || r.qc?.passed !== true) {
    console.error(`Onaylanamaz: durum=${r.status}, kalite=${r.qc?.passed}`);
    process.exit(1);
  }
  r.status = "approved";
  r.approval = { by: process.env.GITHUB_ACTOR || process.env.USERNAME || "yerel", at: new Date().toISOString() };
  upsert(r);
  console.log(`✓ ${id} onaylandı; paylaşım saatinde gönderilecek.`);
}
