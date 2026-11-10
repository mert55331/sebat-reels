import { join, resolve } from "node:path";

export const ROOT = resolve(__dirname, "..", "..");
export const P = {
  root: ROOT,
  public: join(ROOT, "public"),
  output: join(ROOT, "output"),
  content: join(ROOT, "content"),
  db: join(ROOT, "content", "db.json"),
  facts: join(ROOT, "content", "facts.json"),
  angles: join(ROOT, "content", "ad-angles.json"),
  settings: join(ROOT, "config", "settings.json"),
  quran: join(ROOT, "data", "quran"),
};

// Türkiye saatine göre bugünün tarihi (YYYY-MM-DD)
export const todayTR = (tz = "Europe/Istanbul") =>
  new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
