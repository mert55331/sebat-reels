// Var olan bir MP4'ü yeniden kontrol et: npm run qc -- output/2026-11-10/2026-11-10-ad.mp4
import { readFileSync } from "node:fs";
import { mediaChecks, summarize } from "./lib/checks";
import { loadSettings } from "./lib/settings";

const mp4 = process.argv[2];
const ep = JSON.parse(readFileSync(mp4.replace(/\.mp4$/, ".episode.json"), "utf8"));
const checks = mediaChecks(mp4, ep, loadSettings());
for (const c of checks) console.log(`${c.ok ? "✓" : c.severity === "error" ? "✗" : "!"} ${c.label} — ${c.detail}`);
process.exit(summarize(checks).passed ? 0 : 1);
