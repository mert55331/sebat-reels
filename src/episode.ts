// Bir Reels videosunun tam tanımı. Senaryo yazarı (Claude ya da elle yazılmış JSON) bu yapıyı üretir,
// make.ts seslendirmeyi ekler (audio), Remotion bu nesneden videoyu çizer.
import { z } from "zod/v4";

export const SCREEN_KEYS = [
  "landing",
  "welcome",
  "know",
  "routine",
  "wake",
  "struggle",
  "why",
  "planTop",
  "planFull",
  "city",
  "checklist",
] as const;
export const CROP_KEYS = ["planHero", "firstStep", "features", "yolun", "why66", "struggle", "checklist", "vakit"] as const;

const Hook = z.object({
  type: z.literal("hook"),
  lines: z.array(z.string()).min(1).max(3).describe("Ekrana kelime kelime çarpan 1-3 kısa satır (BÜYÜK HARF önerilir)"),
  accent: z.array(z.string()).default([]).describe("Vurgu rengiyle gösterilecek kelimeler"),
});
const Streak = z.object({
  type: z.literal("streak"),
  days: z.number().int().min(5).max(14).describe("Gösterilecek gün sayısı"),
  breakAt: z.number().int().min(2).max(14).describe("Zincirin koptuğu gün"),
  label: z.string().describe("Altta kısa etiket"),
});
const Phone = z.object({
  type: z.literal("phone"),
  screen: z.enum(SCREEN_KEYS),
  scroll: z.array(z.number().min(0).max(1)).length(2).default([0, 0]).describe("Ekran kaydırma oranı başlangıç/bitiş (0-1)"),
  headline: z.string().default(""),
  cards: z.array(z.enum(CROP_KEYS)).max(3).default([]).describe("Telefondan dışarı fırlayan gerçek arayüz kartları"),
});
const Stat = z.object({
  type: z.literal("stat"),
  value: z.string().describe("Büyük sayı/değer, ör. '66' veya '282'"),
  label: z.string(),
  sub: z.string().default(""),
});
const Ayah = z.object({
  type: z.literal("ayah"),
  ref: z.string().regex(/^\d{1,3}:\d{1,3}$/).describe("Sure:ayet, ör. 2:282"),
  words: z.array(z.number().int().min(0)).length(2).optional().describe("Gösterilecek kelime aralığı [başlangıç, bitiş) — metin her zaman Tanzil'den alınır"),
  arabic: z.string().default("").describe("Pipeline doldurur; yazar boş bırakır"),
  meaning: z.string().describe("Türkçe anlam özeti (meal değil, kısa özet)"),
  label: z.string().default("Anlam özeti"),
});
const Mushaf = z.object({
  type: z.literal("mushaf"),
  ref: z.string().regex(/^\d{1,3}:\d{1,3}$/),
  arabic: z.string().default(""),
  caption: z.string(),
});
const Text = z.object({
  type: z.literal("text"),
  kicker: z.string().default(""),
  headline: z.string(),
  sub: z.string().default(""),
});
const List = z.object({
  type: z.literal("list"),
  title: z.string().default(""),
  items: z.array(z.string()).min(2).max(4),
});
const Cta = z.object({
  type: z.literal("cta"),
  headline: z.string(),
  sub: z.string().default(""),
  button: z.string().default("Sebat'ı keşfet"),
});
const Sources = z.object({
  type: z.literal("sources"),
  title: z.string().default("Kaynaklar"),
  items: z.array(z.string()).min(1).max(4),
  badge: z.string().default("Doğrulanmış bilgi"),
});

export const Visual = z.discriminatedUnion("type", [Hook, Streak, Phone, Stat, Ayah, Mushaf, Text, List, Cta, Sources]);
export type Visual = z.infer<typeof Visual>;

export const SceneSpec = z.object({
  vo: z.string().min(2).describe("Bu sahnede söylenecek Türkçe seslendirme metni. Sayıları yazıyla yaz (altmış altı)."),
  visual: Visual,
});
export type SceneSpec = z.infer<typeof SceneSpec>;

export const Script = z.object({
  kind: z.enum(["ad", "fact"]),
  topic: z.string(),
  angle: z.string().describe("Reklamda kullanılan açı veya bilginin kategorisi"),
  hook: z.string().describe("İlk 2 saniyede söylenen cümle"),
  scenes: z.array(SceneSpec).min(4).max(9),
  caption: z.string().describe("Instagram açıklaması (kaynaklar fact videosunda burada da yer alır)"),
  hashtags: z.array(z.string()).min(3).max(12),
  sources: z
    .array(z.object({ title: z.string(), url: z.string().default(""), note: z.string().default("") }))
    .default([]),
  factId: z.string().default("").describe("fact videolarında content/facts.json içindeki kayıt"),
  music: z.enum(["ad-reels", "ad-main", "fact-calm"]).default("ad-reels"),
});
export type Script = z.infer<typeof Script>;

// Seslendirme bilgisi (make.ts doldurur)
export type Word = { text: string; start: number; end: number };
export type SceneAudio = { file: string; duration: number; words: Word[]; lead?: number };
// voRate: süre sınırını aşınca seslendirme bu oranda hızlandırılır (perde korunur), en fazla 1.12
export type Episode = Script & { id: string; date: string; audio: SceneAudio[]; voRate?: number; endHold?: number };
