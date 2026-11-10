// İçerik veritabanı: content/db.json (git'te tutulur → GitHub Actions her çalıştırmada günceller)
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { P } from "./paths";

export type Status =
  | "scripted" // senaryo yazıldı
  | "rendered" // MP4 hazır, kontroller sürüyor
  | "failed" // üretim veya kontrol başarısız — paylaşılmaz
  | "awaiting_approval" // kontrolleri geçti, senin onayını bekliyor
  | "approved" // onaylandı, paylaşım saatini bekliyor
  | "publishing"
  | "published"
  | "publish_failed";

export type DbRecord = {
  id: string; // 2026-11-10-ad
  date: string;
  slot: string;
  kind: "ad" | "fact";
  category: string;
  topic: string;
  angle: string;
  hook: string;
  script: unknown; // tam senaryo (sahneler + seslendirme)
  sources: { title: string; url: string; note: string }[];
  factId?: string;
  queueFile?: string; // ücretsiz modda kullanılan kuyruk senaryosu
  videoFile?: string; // yerel yol veya GitHub Release varlık adı
  videoUrl?: string; // (varsa) herkese açık URL
  caption: string;
  hashtags: string[];
  status: Status;
  qc?: { passed: boolean; checks: unknown[]; at: string };
  approval?: { by: string; at: string };
  publish?: { attempts: number; containerId?: string; mediaId?: string; permalink?: string; publishedAt?: string; lastError?: string };
  errors: { at: string; step: string; message: string }[];
  createdAt: string;
  updatedAt: string;
};

type Db = { records: DbRecord[] };
export const loadDb = (): Db => (existsSync(P.db) ? JSON.parse(readFileSync(P.db, "utf8")) : { records: [] });
export const saveDb = (db: Db) => writeFileSync(P.db, JSON.stringify(db, null, 2) + "\n");

export const upsert = (rec: DbRecord) => {
  const db = loadDb();
  rec.updatedAt = new Date().toISOString();
  const i = db.records.findIndex((r) => r.id === rec.id);
  if (i >= 0) db.records[i] = rec;
  else db.records.push(rec);
  db.records.sort((a, b) => a.id.localeCompare(b.id));
  saveDb(db);
  return rec;
};
export const getRecord = (id: string) => loadDb().records.find((r) => r.id === id);
export const addError = (rec: DbRecord, step: string, e: unknown) => {
  rec.errors.push({ at: new Date().toISOString(), step, message: e instanceof Error ? e.message : String(e) });
};
