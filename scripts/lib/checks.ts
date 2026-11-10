// Kalite kontrolleri: (1) içerik kontrolleri — seslendirme/render öncesi, ucuz
//                     (2) medya kontrolleri — render sonrası, MP4 üzerinde
import { readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Episode, Script, Visual } from "../../src/episode";
import { buildTiming } from "../../src/timing";
import type { DbRecord } from "./db";
import { ffmpeg, ffprobe, grayFrames } from "./media";
import { P } from "./paths";
import type { Settings } from "./settings";

export type CheckResult = { id: string; label: string; ok: boolean; severity: "error" | "warn"; detail: string };
const res = (id: string, label: string, ok: boolean, detail: string, severity: "error" | "warn" = "error"): CheckResult => ({ id, label, ok, severity, detail });

// ---------- Gerçek dışı vaat / riskli ifade listesi ----------
const BANNED: { re: RegExp; why: string }[] = [
  { re: /bilimsel(\s+olarak)?\s+(kanıtlan|ispatlan|kesin)/i, why: "bilimsel kesinlik iddiası" },
  { re: /garanti/i, why: "garanti vaadi" },
  { re: /%\s?100|yüzde\s+yüz/i, why: "yüzde yüz vaadi" },
  { re: /kesinlikle\s+(alışkanlık|başar|kazan)/i, why: "kesin sonuç vaadi" },
  { re: /(66|altmış altı)\s+günde\s+(kesin|mutlaka|garanti)/i, why: "66 gün için kesin sonuç vaadi" },
  { re: /alışkanlığın oturması için gereken süre/i, why: "66 günü bilimsel kural gibi sunma" },
  { re: /\bmucizevi\b|\bsihirli\b/i, why: "abartılı vaat" },
  { re: /(hiç|asla)\s+(kaçırmayacaksın|bırakmayacaksın)/i, why: "kesin sonuç vaadi" },
  { re: /cennet(i|e)?\s+(garanti|kazandır)/i, why: "dini vaat" },
];
const MIRACLE = /(kesin|matematiksel|ispatlanmış)\s+(bir\s+)?mucize/i;

// Ekran yazıları için karakter sınırları (taşmayı önler)
const LIMITS: Record<string, number> = { hookLine: 26, headline: 60, sub: 90, label: 60, item: 44, meaning: 170, cta: 46, source: 90, caption: 50 };
const visualTexts = (v: Visual): [string, string, number][] => {
  switch (v.type) {
    case "hook":
      return v.lines.map((l) => ["hook satırı", l, LIMITS.hookLine]);
    case "streak":
      return [["streak etiketi", v.label, LIMITS.label]];
    case "phone":
      return [["telefon başlığı", v.headline, LIMITS.headline]];
    case "stat":
      return [["sayı", v.value, 6], ["sayı etiketi", v.label, LIMITS.label], ["alt yazı", v.sub, LIMITS.sub]];
    case "ayah":
      return [["anlam", v.meaning, LIMITS.meaning]];
    case "mushaf":
      return [["mushaf alt yazısı", v.caption, LIMITS.caption]];
    case "text":
      return [["başlık", v.headline, LIMITS.headline], ["alt yazı", v.sub, LIMITS.sub], ["üst etiket", v.kicker, 30]];
    case "list":
      return [["liste başlığı", v.title, 40], ...v.items.map((i): [string, string, number] => ["liste maddesi", i, LIMITS.item])];
    case "cta":
      return [["CTA başlığı", v.headline, LIMITS.cta], ["CTA alt yazısı", v.sub, LIMITS.sub], ["buton", v.button, 26]];
    case "sources":
      return v.items.map((i): [string, string, number] => ["kaynak", i, LIMITS.source]);
    case "story":
      return [["sahne yazısı", v.place, 40]];
    case "ayahGrid":
    case "surahBars":
      return [["grafik başlığı", v.label, 44], ["grafik alt yazısı", v.sub, 70]];
    case "ayahCounts":
    case "letters":
      return [["grafik başlığı", v.label, 44]];
    case "illustration":
      return [["çizim başlığı", v.headline, 44], ["çizim alt yazısı", v.sub, 70]];
    case "timeline":
      return [["çizelge başlığı", v.title, 44], ...v.steps.map((x): [string, string, number] => ["çizelge adımı", x, 40])];
  }
};

// Trigram benzerliği (tekrar eden hook'ları yakalamak için)
const grams = (t: string) => {
  const s = ` ${t.toLocaleLowerCase("tr").replace(/[^a-zçğıöşü0-9 ]/g, "")} `;
  const g = new Set<string>();
  for (let i = 0; i < s.length - 2; i++) g.add(s.slice(i, i + 3));
  return g;
};
export const similarity = (a: string, b: string) => {
  const A = grams(a);
  const B = grams(b);
  let n = 0;
  A.forEach((x) => B.has(x) && n++);
  return n / Math.max(1, A.size + B.size - n);
};

type Fact = { id: string; status: string; presentable: boolean; sourcesReviewed?: boolean; verification?: { ok: boolean } };

export const contentChecks = (sc: Script, history: DbRecord[], settings: Settings, date: string): CheckResult[] => {
  const out: CheckResult[] = [];
  const all = [sc.hook, sc.caption, ...sc.scenes.map((s) => s.vo), ...sc.scenes.flatMap((s) => visualTexts(s.visual).map((x) => x[1]))].join(" \n ");

  const hits = BANNED.filter((b) => b.re.test(all)).map((b) => b.why);
  out.push(res("promises", "Gerçek dışı vaat yok", hits.length === 0, hits.length ? `Bulunan: ${hits.join(", ")}` : "Yasaklı ifade bulunmadı"));
  out.push(res("miracle", "Tartışmalı bilgi 'kesin mucize' olarak sunulmuyor", !MIRACLE.test(all), MIRACLE.test(all) ? "'kesin mucize' benzeri ifade var" : "Uygun"));

  const over = sc.scenes.flatMap((s) => visualTexts(s.visual).filter(([, t, max]) => t && t.length > max).map(([k, t, max]) => `${k}: "${t}" (${t.length}/${max})`));
  out.push(res("overflow", "Ekran yazıları sınırlar içinde (taşma yok)", over.length === 0, over.length ? over.join(" | ") : "Tüm yazılar sınırlar içinde"));

  const words = sc.scenes.reduce((a, s) => a + s.vo.split(/\s+/).length, 0);
  const est = words * 0.5 + sc.scenes.length * 0.22 + 1.0; // 10.11.2026 renderlarına göre kalibre
  const d = settings.durations[sc.kind];
  out.push(res("est-duration", "Tahmini süre uygun", est >= d.min - 2.5 && est <= d.max + 1.5, `${words} kelime ≈ ${est.toFixed(1)} sn (hedef ${d.min}-${d.max})`, "warn"));

  if (sc.kind === "ad") {
    const last = sc.scenes[sc.scenes.length - 1].visual;
    out.push(res("cta", "Son sahne CTA", last.type === "cta", last.type === "cta" ? `"${last.headline}"` : `Son sahne: ${last.type}`));
    const realScreens = sc.scenes.some((s) => s.visual.type === "phone");
    out.push(res("screens", "Gerçek uygulama ekranı kullanılıyor", realScreens, realScreens ? "Var" : "Telefon/ekran sahnesi yok"));
  }

  if (sc.kind === "fact") {
    const facts = (JSON.parse(readFileSync(P.facts, "utf8")) as { facts: Fact[] }).facts;
    const f = facts.find((x) => x.id === sc.factId);
    const ok = !!f && f.status === "verified" && f.presentable && !!f.verification?.ok && f.sourcesReviewed === true;
    out.push(
      res(
        "fact-verified",
        "Dini bilgi doğrulanmış kaynaktan",
        ok,
        !f
          ? `Bilgi bankasında yok: ${sc.factId}`
          : `durum=${f.status}, sunulabilir=${f.presentable}, kod doğrulaması=${f.verification?.ok}, kaynaklar incelendi=${f.sourcesReviewed === true}`,
      ),
    );
    out.push(res("sources", "Kaynaklar açıklamada", sc.sources.length > 0 && sc.sources.every((s) => sc.caption.includes(s.title.slice(0, 20))), `${sc.sources.length} kaynak`));
  }

  // Tekrar kontrolü (son N gün)
  const since = new Date(new Date(date).getTime() - settings.avoidRepeatDays * 864e5).toISOString().slice(0, 10);
  const recent = history.filter((r) => r.date >= since && r.kind === sc.kind && r.status !== "failed");
  const sims = recent.map((r) => ({ r, s: similarity(r.hook, sc.hook) })).sort((a, b) => b.s - a.s);
  const top = sims[0];
  out.push(
    res("repeat-hook", "Hook son 30 günle aynı değil", !top || top.s < 0.55, top ? `En benzer: ${top.r.date} "${top.r.hook}" (benzerlik ${(top.s * 100).toFixed(0)}%)` : "Geçmiş kayıt yok"),
  );
  if (sc.kind === "fact") {
    const same = recent.find((r) => r.factId && r.factId === sc.factId);
    out.push(res("repeat-fact", "Bilgi son 30 günde kullanılmamış", !same, same ? `${same.date} tarihinde kullanıldı` : "Uygun"));
  } else {
    const same = recent.find((r) => r.angle === sc.angle);
    out.push(res("repeat-angle", "Reklam açısı son 30 günde kullanılmamış", !same, same ? `${same.date} tarihinde kullanıldı` : "Uygun", "warn"));
  }
  return out;
};

// ---------- Medya kontrolleri ----------
export const mediaChecks = (file: string, ep: Episode, settings: Settings): CheckResult[] => {
  const out: CheckResult[] = [];
  const pr = ffprobe(["-v", "error", "-print_format", "json", "-show_format", "-show_streams", file]);
  let info: { format?: { duration?: string }; streams?: { codec_type: string; codec_name: string; width?: number; height?: number; pix_fmt?: string }[] } = {};
  try {
    info = JSON.parse(pr.out);
  } catch {
    /* aşağıda hata olarak raporlanır */
  }
  const v = info.streams?.find((s) => s.codec_type === "video");
  const a = info.streams?.find((s) => s.codec_type === "audio");
  out.push(res("opens", "Video açılıyor", pr.code === 0 && !!v, pr.code === 0 ? "ffprobe okudu" : pr.err.slice(0, 200)));
  const dur = Number(info.format?.duration ?? 0);
  const d = settings.durations[ep.kind];
  out.push(res("duration", "Süre doğru", dur >= d.min && dur <= d.max, `${dur.toFixed(1)} sn (hedef ${d.min}-${d.max})`));
  out.push(res("resolution", "Çözünürlük 1080×1920 (9:16)", v?.width === 1080 && v?.height === 1920, `${v?.width}×${v?.height}`));
  out.push(res("codec", "H.264 + AAC", v?.codec_name === "h264" && a?.codec_name === "aac" && v?.pix_fmt === "yuv420p", `${v?.codec_name}/${v?.pix_fmt} + ${a?.codec_name}`));

  // Ses seviyesi (EBU R128, loudnorm ölçümü)
  const lo = analyze(file, { af: "loudnorm=print_format=json" });
  const m = lo.match(/"input_i"\s*:\s*"(-?[\d.inf]+)"/);
  const lufs = m && isFinite(Number(m[1])) ? Number(m[1]) : -99;
  out.push(res("audio", "Ses var", !!a && lufs > -35, `Entegre ses yüksekliği ${lufs.toFixed(1)} LUFS`));
  out.push(res("loudness", "Ses seviyesi Instagram için uygun (-18…-9 LUFS)", lufs >= -18 && lufs <= -9, `${lufs.toFixed(1)} LUFS`, "warn"));

  // Siyah ve donmuş kareler (36x64 gri kareler üzerinde)
  const frames = grayFrames(file);
  const fps = 30;
  const mean = (fr: Uint8Array) => fr.reduce((x, y) => x + y, 0) / fr.length;
  const blackRuns: string[] = [];
  const freezeRuns: string[] = [];
  let bStart = -1;
  let zStart = -1;
  for (let i = 0; i <= frames.length; i++) {
    const isBlack = i < frames.length && mean(frames[i]) < 6;
    if (isBlack && bStart < 0) bStart = i;
    if (!isBlack && bStart >= 0) {
      if (i - bStart >= 6) blackRuns.push(`${(bStart / fps).toFixed(1)}-${(i / fps).toFixed(1)}s`);
      bStart = -1;
    }
    let same = false;
    if (i > 0 && i < frames.length) {
      let d = 0;
      for (let k = 0; k < frames[i].length; k++) d += Math.abs(frames[i][k] - frames[i - 1][k]);
      same = d / frames[i].length < 0.15;
    }
    if (same && zStart < 0) zStart = i - 1;
    if (!same && zStart >= 0) {
      if (i - zStart >= 75) freezeRuns.push(`${(zStart / fps).toFixed(1)}-${(i / fps).toFixed(1)}s`);
      zStart = -1;
    }
  }
  out.push(res("frames", "Kareler okunabiliyor", frames.length > 0 && Math.abs(frames.length / fps - dur) < 1, `${frames.length} kare`));
  out.push(res("black", "Siyah/boş kare yok", blackRuns.length === 0, blackRuns.length ? blackRuns.join(", ") : "Bulunmadı"));
  out.push(res("freeze", "Donmuş/bozuk görüntü yok (2.5 sn+)", freezeRuns.length === 0, freezeRuns.length ? `Donma: ${freezeRuns.join(", ")}` : "Bulunmadı", "warn"));

  // Seslendirme anlaşılırlığı: konuşma hızı ve hizalama (her sahnede kelime var mı)
  const rates = ep.audio.map((x, i) => ({ i, r: x.words.length / Math.max(0.1, x.duration) }));
  const bad = rates.filter((x) => x.r < 1.0 || x.r > 4.4 || ep.audio[x.i].words.length === 0);
  out.push(res("speech", "Seslendirme hızı anlaşılır (1.0-4.4 kelime/sn)", bad.length === 0, rates.map((x) => x.r.toFixed(1)).join(" / ")));

  // Altyazı: her kelime için zaman var, sahneler arası boşluk yok
  const T = buildTiming(ep);
  const missing = T.scenes.filter((s, i) => s.words.length < ep.scenes[i].vo.split(/\s+/).length * 0.8);
  out.push(res("captions", "Altyazılar seslendirmeyle senkron", missing.length === 0, missing.length ? `Eksik hizalama: sahne ${missing.map((s) => s.index + 1).join(",")}` : "Tüm kelimeler zamanlı"));
  return out;
};

export const summarize = (checks: CheckResult[]) => {
  const errors = checks.filter((c) => !c.ok && c.severity === "error");
  const warns = checks.filter((c) => !c.ok && c.severity === "warn");
  return { passed: errors.length === 0, errors, warns };
};

// Remotion'un ffmpeg derlemesinde "null" çıktı yok; analizleri geçici dosyaya yazıp siliyoruz
function analyze(file: string, filter: { af?: string; vf?: string }) {
  const tmp = join(tmpdir(), `qc-${Date.now()}-${Math.random().toString(36).slice(2)}.${filter.af ? "wav" : "mp4"}`);
  const args = ["-hide_banner", "-nostats", "-y", "-i", file];
  if (filter.af) args.push("-vn", "-af", filter.af, "-c:a", "pcm_s16le", tmp);
  else args.push("-an", "-vf", `${filter.vf},scale=270:480`, "-c:v", "libx264", "-preset", "ultrafast", "-crf", "45", tmp);
  const r = ffmpeg(args);
  rmSync(tmp, { force: true });
  return r.err;
}
