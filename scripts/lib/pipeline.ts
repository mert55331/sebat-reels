// Bir videonun uçtan uca üretimi: senaryo → kontroller → seslendirme → render → kalite kontrolü → kayıt
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { Episode, Script } from "../../src/episode";
import { buildTiming, FPS } from "../../src/timing";
import { CheckResult, contentChecks, mediaChecks, summarize } from "./checks";
import { addError, DbRecord, loadDb, upsert } from "./db";
import { P } from "./paths";
import { allAyahs, allahCount, ayahSlice, ayahText, surahs } from "./quran";
import { renderEpisode, renderStills } from "./render";
import { loadSettings, Settings } from "./settings";
import { makeMusic, speak } from "./tts";
import { FactRecord, reviewScript, writeAd, writeFact } from "./writer";

const log = (...a: unknown[]) => console.log(new Date().toISOString().slice(11, 19), ...a);

// Ayet metinlerini her zaman Tanzil'den doldur (yazarın yazdığı Arapça yok sayılır)
export const fillQuran = (sc: Script): Script => ({
  ...sc,
  scenes: sc.scenes.map((s) => {
    const v = s.visual;
    if (v.type === "ayah") return { ...s, visual: { ...v, arabic: ayahSlice(v.ref, v.words) } };
    if (v.type === "mushaf") return { ...s, visual: { ...v, arabic: ayahText(v.ref).text } };
    if (v.type === "ayahGrid") {
      const refs = allAyahs("quran-simple-clean").map((a) => a.ref);
      return { ...s, visual: { ...v, total: refs.length, idx: v.highlight.map((r) => refs.indexOf(r)).filter((i) => i >= 0) } };
    }
    if (v.type === "surahBars") {
      const su = surahs("quran-simple-clean");
      const text = (n: number) => su[n - 1].ayahs.map((_, i) => ayahText(`${n}:${i + 1}`, "quran-simple-clean").text);
      let hl = v.highlight;
      if (v.match === "noAllah") hl = su.map((x) => x.number).filter((n) => !text(n).some((t) => allahCount(t) > 0));
      if (v.match === "allahEveryAyah") hl = su.map((x) => x.number).filter((n) => text(n).every((t) => allahCount(t) > 0));
      return { ...s, visual: { ...v, highlight: hl, lengths: su.map((x) => x.ayahs.length) } };
    }
    if (v.type === "ayahCounts") {
      const su = surahs("quran-simple-clean")[v.surah - 1];
      const counts = su.ayahs.map((_, i) => allahCount(ayahText(`${v.surah}:${i + 1}`, "quran-simple-clean").text));
      return { ...s, visual: { ...v, counts } };
    }
    if (v.type === "letters") {
      const norm = (t: string) => t.replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي");
      const t = norm(ayahText(v.ref, "quran-simple-clean").text);
      const found = "ابتثجحخدذرزسشصضطظعغفقكلمنهوي".split("").map((ch) => t.includes(ch));
      return { ...s, visual: { ...v, found } };
    }
    return s;
  }),
});

const facts = () => (JSON.parse(readFileSync(P.facts, "utf8")) as { facts: (FactRecord & { status: string; presentable: boolean; sourcesReviewed?: boolean; verification?: { ok: boolean } })[] }).facts;
const usable = () => facts().filter((f) => f.status === "verified" && f.presentable && f.verification?.ok && f.sourcesReviewed);

// Son 30 günde kullanılmamış konu seç
const pickAngle = (hist: DbRecord[], s: Settings, date: string) => {
  const A = JSON.parse(readFileSync(P.angles, "utf8")) as { angles: { id: string; title: string }[] };
  const since = new Date(new Date(date).getTime() - s.avoidRepeatDays * 864e5).toISOString().slice(0, 10);
  const used = new Set(hist.filter((r) => r.kind === "ad" && r.date >= since).map((r) => r.angle));
  const free = A.angles.filter((a) => !used.has(a.id));
  const pool = free.length ? free : A.angles;
  return pool[Math.floor(Math.random() * pool.length)];
};
const pickFact = (hist: DbRecord[], s: Settings, date: string) => {
  const since = new Date(new Date(date).getTime() - s.avoidRepeatDays * 864e5).toISOString().slice(0, 10);
  const used = new Set(hist.filter((r) => r.kind === "fact" && r.date >= since).map((r) => r.factId));
  const everUsed = new Set(hist.filter((r) => r.kind === "fact" && r.status !== "failed").map((r) => r.factId));
  const list = usable();
  return list.find((f) => !everUsed.has(f.id)) ?? list.find((f) => !used.has(f.id)) ?? null;
};

export const ensureMusic = async () => {
  const f = join(P.public, "music", "fact-calm.mp3");
  if (existsSync(f)) return;
  log("Dini bilgi videoları için müzik üretiliyor (bir kez)...");
  await makeMusic(
    "Calm, reverent and warm ambient underscore for a short educational video, 40 seconds, instrumental, no vocals, no drums. " +
      "Soft sustained strings and gentle piano with a subtle oud-like plucked texture, slow tempo, spacious reverb, hopeful and contemplative, steady level without big drops.",
    40,
    f,
  );
};

// content/queue/<tür>/*.json — dosya adı sırasıyla, daha önce kullanılmamış ilk senaryo
export const nextFromQueue = (kind: "ad" | "fact", hist: DbRecord[]) => {
  const dir = join(P.content, "queue", kind);
  if (!existsSync(dir)) return null;
  // Önceki günlerde denenmiş (başarısız olsa bile) senaryo tekrar kullanılmaz; kuyruk tıkanmaz
  const used = new Set(hist.map((r) => r.queueFile));
  const files = readdirSync(dir).filter((f) => f.endsWith(".json")).sort();
  const f = files.find((x) => !used.has(`content/queue/${kind}/${x}`));
  return f ? join(dir, f) : null;
};
export const queueLeft = (kind: "ad" | "fact", hist: DbRecord[]) => {
  const dir = join(P.content, "queue", kind);
  if (!existsSync(dir)) return 0;
  const used = new Set(hist.map((r) => r.queueFile));
  return readdirSync(dir).filter((f) => f.endsWith(".json") && !used.has(`content/queue/${kind}/${f}`)).length;
};

export type MakeOptions = { kind: "ad" | "fact"; date: string; slot?: string; scriptFile?: string; skipReview?: boolean };

export const produce = async (opts: MakeOptions): Promise<DbRecord> => {
  let o = opts;
  const s = loadSettings();
  const slot = o.slot ?? o.kind;
  const id = `${o.date}-${slot}`;
  const outDir = join(P.output, o.date);
  mkdirSync(outDir, { recursive: true });
  const hist = loadDb().records.filter((r) => r.id !== id);
  const now = new Date().toISOString();
  const rec: DbRecord = {
    id,
    date: o.date,
    slot,
    kind: o.kind,
    category: "",
    topic: "",
    angle: "",
    hook: "",
    script: null,
    sources: [],
    caption: "",
    hashtags: [],
    status: "scripted",
    errors: [],
    createdAt: now,
    updatedAt: now,
  };

  try {
    // 1) Senaryo
    let script: Script | null = null;
    let reference = "";
    let checks: CheckResult[] = [];
    // Ücretsiz mod: Claude API anahtarı yoksa önceden yazılmış senaryo kuyruğundan sıradakini al
    const useQueue = !o.scriptFile && (s.writer.mode === "queue" || !process.env.ANTHROPIC_API_KEY);
    if (useQueue) {
      const q = nextFromQueue(o.kind, hist);
      if (!q) throw new Error(`Senaryo kuyruğu boş (content/queue/${o.kind}). Yeni senaryolar eklenmeden video üretilmez.`);
      o = { ...o, scriptFile: q };
      rec.queueFile = relative(P.root, q).replace(/\\/g, "/");
      log(`Kuyruktan senaryo: ${rec.queueFile}`);
      const raw = JSON.parse(readFileSync(q, "utf8"));
      if (raw.prebuilt) return await publishPrebuilt(rec, raw, hist, s, o.date);
    }
    for (let attempt = 1; attempt <= 3 && !script; attempt++) {
      let sc: Script;
      if (o.scriptFile) {
        sc = Script.parse(JSON.parse(readFileSync(o.scriptFile, "utf8")));
      } else if (o.kind === "ad") {
        const angle = pickAngle(hist, s, o.date);
        log(`Reklam açısı: ${angle.title} (deneme ${attempt})`);
        sc = await writeAd(angle, hist, s);
        reference = readFileSync(P.angles, "utf8");
      } else {
        const fact = pickFact(hist, s, o.date);
        if (!fact) throw new Error("Kullanılabilir doğrulanmış bilgi kalmadı. content/facts.json'a yeni doğrulanmış bilgi ekleyin.");
        log(`Bilgi: ${fact.title} (deneme ${attempt})`);
        sc = await writeFact(fact, hist, s);
        reference = JSON.stringify(fact, null, 2);
      }
      sc = fillQuran(sc);
      checks = contentChecks(sc, hist, s, o.date);
      if (!o.scriptFile && !o.skipReview) {
        const rv = await reviewScript(sc, reference, s);
        checks.push({ id: "review", label: "Editör denetimi (ikinci kontrol)", ok: rv.ok, severity: "error", detail: rv.issues.join(" | ") || "Sorun yok" });
      }
      const sum = summarize(checks);
      if (sum.passed) script = sc;
      else {
        log("İçerik kontrolü geçmedi:", sum.errors.map((e) => `${e.label}: ${e.detail}`).join(" || "));
        if (o.scriptFile) break;
      }
    }
    if (!script) throw new Error(`İçerik kontrolleri geçilemedi: ${summarize(checks).errors.map((e) => e.label).join(", ")}`);

    Object.assign(rec, {
      category: script.kind === "fact" ? (facts().find((f) => f.id === script!.factId)?.category ?? "") : "Sebat reklamı",
      topic: script.topic,
      angle: script.angle,
      hook: script.hook,
      script,
      sources: script.sources,
      factId: script.factId || undefined,
      caption: script.caption,
      hashtags: script.hashtags,
    });
    upsert(rec);

    // 2) Seslendirme
    if (script.music === "fact-calm") await ensureMusic();
    const voDir = join(P.public, "episodes", id);
    const audio: Episode["audio"] = [];
    // Aynı metin için daha önce üretilmiş ses varsa yeniden kullan (kredi harcamaz, yeniden denemelerde tutarlı)
    const prevEpFile = join(outDir, `${id}.episode.json`);
    const prevEp: Episode | null = existsSync(prevEpFile) ? JSON.parse(readFileSync(prevEpFile, "utf8")) : null;
    for (let i = 0; i < script.scenes.length; i++) {
      const file = join(voDir, `vo-${String(i + 1).padStart(2, "0")}.mp3`);
      const old = prevEp?.scenes[i]?.vo === script.scenes[i].vo ? prevEp?.audio[i] : undefined;
      if (old && existsSync(join(P.public, old.file))) {
        audio.push(old);
        log(`  seslendirme ${i + 1}/${script.scenes.length}: önceki kayıt kullanıldı (${old.duration.toFixed(2)} sn)`);
        continue;
      }
      const r = await speak({
        text: script.scenes[i].vo,
        out: file,
        voiceId: s.voice.voiceId,
        model: s.voice.model,
        prev: script.scenes[i - 1]?.vo,
        next: script.scenes[i + 1]?.vo,
        // Dini bilgi: daha sakin ve duygulu okuma; reklam: enerjik
        style: script.kind === "fact" ? { speed: 0.97, style: 0.4, stability: 0.5 } : undefined,
      });
      audio.push({ file: relative(P.public, file).replace(/\\/g, "/"), duration: r.duration, words: r.words, lead: r.lead });
      log(`  seslendirme ${i + 1}/${script.scenes.length}: ${r.duration.toFixed(2)} sn`);
    }
    const ep: Episode = { ...script, id, date: o.date, audio };
    // Seslendirme süresi her üretimde biraz değişir; sınırı aşarsa perdeyi koruyarak en fazla %12 hızlandır
    const maxSec = s.durations[script.kind].max - 0.3;
    const total0 = buildTiming(ep).total / FPS;
    if (total0 > maxSec) {
      const speech = audio.reduce((x, a) => x + a.duration, 0);
      const pad = total0 - speech;
      const rate = speech / Math.max(1, maxSec - pad);
      ep.voRate = Math.round(Math.min(1.12, rate) * 1000) / 1000;
      log(`Süre ${total0.toFixed(1)} sn > ${maxSec} sn → seslendirme hızı x${ep.voRate}`);
    }
    // Kısa kaldıysa son sahneyi (CTA/kaynaklar) en fazla 3 sn uzat
    const minSec = s.durations[script.kind].min + 0.3;
    if (total0 < minSec) {
      ep.endHold = Math.round(Math.min(3, minSec - total0) * 100) / 100;
      log(`Süre ${total0.toFixed(1)} sn < ${minSec} sn → son sahne +${ep.endHold} sn`);
    }
    writeFileSync(join(outDir, `${id}.episode.json`), JSON.stringify(ep, null, 1));
    writeFileSync(join(P.root, "src", "preview-episode.json"), JSON.stringify(ep, null, 1)); // Studio önizlemesi
    log(`Süre: ${(buildTiming(ep).total / FPS).toFixed(1)} sn`);

    // 3) Render
    const mp4 = join(outDir, `${id}.mp4`);
    let last = 0;
    await renderEpisode(ep, mp4, (p) => {
      if (p - last >= 0.2) {
        last = p;
        log(`  render %${Math.round(p * 100)}`);
      }
    });
    rec.status = "rendered";
    rec.videoFile = relative(P.root, mp4).replace(/\\/g, "/");
    upsert(rec);
    const stills = await renderStills(ep, join(outDir, `${id}-kareler`));

    // 4) Kalite kontrolü
    const media = mediaChecks(mp4, ep, s);
    const all = [...checks, ...media];
    const sum = summarize(all);
    rec.qc = { passed: sum.passed, checks: all, at: new Date().toISOString() };
    rec.status = !sum.passed ? "failed" : s.publishing.requireApproval ? "awaiting_approval" : "approved";
    if (!sum.passed) addError(rec, "qc", sum.errors.map((e) => `${e.label}: ${e.detail}`).join(" | "));
    upsert(rec);
    writeReport(rec, all, stills, outDir);
    log(sum.passed ? `✓ ${id} hazır (${rec.status})` : `✗ ${id} kalite kontrolünü geçemedi`);
    return rec;
  } catch (e) {
    rec.status = "failed";
    addError(rec, "produce", e);
    upsert(rec);
    log(`✗ ${id}: ${e instanceof Error ? e.message : e}`);
    return rec;
  }
};

const writeReport = (rec: DbRecord, checks: CheckResult[], stills: string[], dir: string) => {
  const icon = (c: CheckResult) => (c.ok ? "✅" : c.severity === "error" ? "❌" : "⚠️");
  const sc = rec.script as Script;
  const md = [
    `# ${rec.id} — ${rec.kind === "ad" ? "Sebat reklamı" : "Dini bilgi"}`,
    ``,
    `**Durum:** ${rec.status}  `,
    `**Konu:** ${rec.topic}  `,
    `**Hook:** ${rec.hook}`,
    ``,
    `## Kalite kontrolü`,
    ...checks.map((c) => `- ${icon(c)} **${c.label}** — ${c.detail}`),
    ``,
    `## Senaryo`,
    ...sc.scenes.map((x, i) => `${i + 1}. *(${x.visual.type})* ${x.vo}`),
    ``,
    `## Instagram açıklaması`,
    rec.caption,
    ``,
    rec.hashtags.join(" "),
    ``,
    `## Kontrol kareleri`,
    ...stills.map((f) => `![](${relative(dir, f).replace(/\\/g, "/")})`),
  ].join("\n");
  writeFileSync(join(dir, `${rec.id}-rapor.md`), md);
  copyFileSync(join(dir, `${rec.id}-rapor.md`), join(dir, `${rec.id}-rapor.txt`));
};

// Önceden render edilmiş (eski reklam testlerinden seçilmiş) video: seslendirme/render yapılmaz,
// metin ve medya kontrollerinden geçip doğrudan paylaşım sırasına girer.
type Prebuilt = { kind: "ad" | "fact"; prebuilt: string; topic: string; angle: string; hook: string; lines: string[]; caption: string; hashtags: string[] };
const publishPrebuilt = async (rec: DbRecord, p: Prebuilt, hist: DbRecord[], s: Settings, date: string): Promise<DbRecord> => {
  const src = join(P.root, p.prebuilt);
  const outDir = join(P.output, date);
  mkdirSync(outDir, { recursive: true });
  const mp4 = join(outDir, `${rec.id}.mp4`);
  copyFileSync(src, mp4);
  // İçerik kontrolleri için metni tek sahneli bir senaryo gibi değerlendir
  const pseudo = {
    kind: p.kind,
    topic: p.topic,
    angle: p.angle,
    hook: p.hook,
    scenes: [
      ...p.lines.slice(0, -1).map((l) => ({ vo: l, visual: { type: "text" as const, headline: "", kicker: "", sub: "" } })),
      { vo: p.lines[p.lines.length - 1], visual: { type: "cta" as const, headline: "Sebat", sub: "", button: "Sebat" } },
      { vo: "x", visual: { type: "phone" as const, screen: "planTop" as const, headline: "", cards: [], scroll: [0, 0] } },
    ],
    caption: p.caption,
    hashtags: p.hashtags,
    sources: [],
    factId: "",
    music: "ad-main" as const,
  } as Script;
  const content = contentChecks(pseudo, hist, s, date).filter((c) => ["promises", "miracle", "repeat-hook", "repeat-angle"].includes(c.id));
  const fake: Episode = { ...pseudo, id: rec.id, date, audio: [] };
  const media = mediaChecks(mp4, fake, s).filter((c) => !["speech", "captions"].includes(c.id));
  const all = [...content, ...media];
  const sum = summarize(all);
  Object.assign(rec, {
    category: "Sebat reklamı (hazır video)",
    topic: p.topic,
    angle: p.angle,
    hook: p.hook,
    script: { prebuilt: p.prebuilt, lines: p.lines },
    caption: p.caption,
    hashtags: p.hashtags,
    videoFile: relative(P.root, mp4).replace(/\\/g, "/"),
    qc: { passed: sum.passed, checks: all, at: new Date().toISOString() },
    status: !sum.passed ? "failed" : s.publishing.requireApproval ? "awaiting_approval" : "approved",
  });
  if (!sum.passed) addError(rec, "qc", sum.errors.map((e) => `${e.label}: ${e.detail}`).join(" | "));
  upsert(rec);
  writeFileSync(join(outDir, `${rec.id}-rapor.md`), [`# ${rec.id} — hazır video`, "", ...all.map((c) => `- ${c.ok ? "✅" : "❌"} ${c.label} — ${c.detail}`)].join("\n"));
  log(sum.passed ? `✓ ${rec.id} hazır video (${rec.status})` : `✗ ${rec.id} hazır video kontrolü geçemedi`);
  return rec;
};
