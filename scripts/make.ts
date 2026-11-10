// Tek video üret. Örnekler:
//   npm run make -- --kind ad                              (Claude yeni senaryo yazar)
//   npm run make -- --kind fact --script content/scripts/x.json  (elle yazılmış senaryo)
//   npm run make -- --kind ad --date 2026-11-11 --slot ad
import { produce } from "./lib/pipeline";
import { todayTR } from "./lib/paths";
import { loadSettings } from "./lib/settings";

const arg = (k: string) => {
  const i = process.argv.indexOf(`--${k}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
};
const kind = arg("kind") as "ad" | "fact";
if (kind !== "ad" && kind !== "fact") {
  console.error("Kullanım: npm run make -- --kind ad|fact [--script dosya.json] [--date YYYY-MM-DD] [--slot ad]");
  process.exit(2);
}
produce({
  kind,
  date: arg("date") ?? todayTR(loadSettings().timezone),
  slot: arg("slot"),
  scriptFile: arg("script"),
  skipReview: process.argv.includes("--no-review"),
}).then((r) => process.exit(r.status === "failed" ? 1 : 0));
