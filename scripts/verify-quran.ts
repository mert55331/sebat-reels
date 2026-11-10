// Bilgi bankasındaki sayısal iddiaları Tanzil metni üzerinde yeniden sayar.
// Kullanım: npm run verify:quran            (hepsi)
//           npm run verify:quran -- <id>    (tek kayıt)
// Bir kontrol başarısız olursa kaydın durumu 'failed' olur ve o bilgi videoya giremez.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { allAyahs, allahCount, ayahText, letters, surahs, words } from "./lib/quran";
import { P } from "./lib/paths";

type Check = { type: string; expected?: unknown; pattern?: string; page?: number; surah?: number; text?: string };
type Fact = { id: string; status: string; presentable: boolean; checks: Check[]; lastVerified?: string; verification?: unknown };

const ED = "quran-simple-clean" as const;
const tokens = () => allAyahs(ED).flatMap((a) => a.text.split(/\s+/));

const run = (c: Check): { ok: boolean; got: unknown; method: string } => {
  switch (c.type) {
    case "longestAyah": {
      const all = allAyahs(ED).map((a) => ({ ref: a.ref, w: words(a.text).length, l: letters(a.text) }));
      const byW = [...all].sort((x, y) => y.w - x.w)[0];
      const byL = [...all].sort((x, y) => y.l - x.l)[0];
      return {
        ok: byW.ref === c.expected && byL.ref === c.expected,
        got: { byWords: `${byW.ref} (${byW.w} kelime)`, byLetters: `${byL.ref} (${byL.l} harf)` },
        method: "6236 ayetin her biri için kelime (durak işaretleri hariç) ve harf sayısı",
      };
    }
    case "pageOnly": {
      const refs = surahs("quran-uthmani").flatMap((s) => s.ayahs.filter((a) => a.page === c.page).map((a) => `${s.number}:${a.numberInSurah}`));
      return { ok: JSON.stringify(refs) === JSON.stringify(c.expected), got: refs, method: `Medine Mushafı sayfa ${c.page} üzerindeki ayetler` };
    }
    case "shortestSurah": {
      const list = surahs(ED).map((su) => ({
        s: su.number,
        w: su.ayahs.reduce((acc, _, i) => acc + words(ayahText(`${su.number}:${i + 1}`, ED).text).length, 0),
      }));
      list.sort((a, b) => a.w - b.w);
      return { ok: list[0].s === c.expected, got: list.slice(0, 3), method: "Her surenin besmele hariç kelime toplamı" };
    }
    case "surahWords": {
      const su = surahs(ED)[(c.surah ?? 1) - 1];
      const w = su.ayahs.reduce((acc, _, i) => acc + words(ayahText(`${su.number}:${i + 1}`, ED).text).length, 0);
      return { ok: w === c.expected, got: w, method: "Besmele hariç kelime sayısı" };
    }
    case "basmalaCount": {
      const raw = surahs(ED).flatMap((s) => s.ayahs.map((a) => a.text)).join(" ");
      const n = raw.split("بسم الله الرحمن الرحيم").length - 1;
      return { ok: n === c.expected, got: n, method: "Sure başları + metin içindeki besmeleler" };
    }
    case "muqattaatCount": {
      const M = new Set(["الم", "المص", "الر", "المر", "كهيعص", "طه", "طسم", "طس", "يس", "ص", "حم", "ق", "ن"]);
      const list: number[] = [];
      for (let s = 1; s <= 114; s++) if (M.has(ayahText(`${s}:1`, ED).text.split(/\s+/)[0])) list.push(s);
      return { ok: list.length === c.expected, got: { count: list.length, surahs: list }, method: "İlk ayetin ilk kelimesi kesik harf mi" };
    }
    case "refrainCount": {
      const su = surahs(ED)[(c.surah ?? 1) - 1];
      const n = su.ayahs.filter((_, i) => ayahText(`${su.number}:${i + 1}`, ED).text.trim() === (c as { text?: string }).text).length;
      return { ok: n === c.expected, got: n, method: `${c.surah}. surede tekrar eden ayet sayısı` };
    }
    case "longestSurah": {
      const top = surahs(ED).map((s) => ({ s: s.number, n: s.ayahs.length })).sort((a, b) => b.n - a.n)[0];
      return { ok: top.s === c.expected, got: top, method: "Ayet sayısına göre en uzun sure" };
    }
    case "allLetters": {
      const L = "ابتثجحخدذرزسشصضطظعغفقكلمنهوي".split("");
      const norm = (t: string) => t.replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي");
      const refs = allAyahs(ED).filter((a) => L.every((ch) => norm(a.text).includes(ch))).map((a) => a.ref);
      return { ok: JSON.stringify(refs) === JSON.stringify(c.expected), got: refs, method: "28 harfin hepsini içeren ayetler (hemze/te-i merbuta normalize)" };
    }
    case "noMatchInSurah": {
      const su = surahs(ED)[(c.surah ?? 1) - 1];
      const re = new RegExp(c.pattern!);
      const n = su.ayahs.filter((_, i) => re.test(ayahText(`${su.number}:${i + 1}`, ED).text)).length;
      return { ok: n === 0, got: n, method: `${c.surah}. surede /${c.pattern}/ geçen ayet sayısı (alt dizi, en katı)` };
    }
    case "everyAyah": {
      const re = new RegExp(c.pattern!, "g");
      const list: number[] = [];
      let total = 0;
      for (const su of surahs(ED)) {
        const counts = su.ayahs.map((_, i) => (ayahText(`${su.number}:${i + 1}`, ED).text.match(re) ?? []).length);
        if (counts.every((x) => x > 0)) list.push(su.number);
        if (su.number === c.surah) total = counts.reduce((a, b) => a + b, 0);
      }
      return { ok: JSON.stringify(list) === JSON.stringify(c.expected), got: { sureler: list, toplam: total }, method: `Her ayetinde /${c.pattern}/ geçen sureler` };
    }
    case "phrase": {
      const refs = allAyahs(ED).filter((a) => a.text.includes(c.text!)).map((a) => a.ref);
      return { ok: JSON.stringify(refs) === JSON.stringify(c.expected), got: refs, method: `"${c.text}" ifadesinin geçtiği ayetler` };
    }
    case "noAllahSurahs": {
      const list = surahs(ED).map((s) => s.number).filter((n) => surahs(ED)[n - 1].ayahs.every((_, i) => allahCount(ayahText(`${n}:${i + 1}`, ED).text) === 0));
      return { ok: list.length === c.expected, got: { sayi: list.length, sureler: list }, method: "'Allah' kelimesi (kelime düzeyinde) hiç geçmeyen sureler" };
    }
    case "countToken":
    case "report": {
      const re = new RegExp(c.pattern!);
      const n = tokens().filter((t) => re.test(t)).length;
      return { ok: c.type === "report" ? true : n === c.expected, got: n, method: `Kelime eşleşmesi: /${c.pattern}/ (simple-clean metin)` };
    }
    default:
      return { ok: false, got: null, method: `Bilinmeyen kontrol: ${c.type}` };
  }
};

export const verifyFacts = (only?: string) => {
  const db = JSON.parse(readFileSync(P.facts, "utf8")) as { facts: Fact[] };
  const outDir = join(P.root, "data", "verification");
  mkdirSync(outDir, { recursive: true });
  const today = new Date().toISOString().slice(0, 10);
  let failed = 0;
  for (const f of db.facts) {
    if (only && f.id !== only) continue;
    const results = f.checks.map((c) => ({ check: c, ...run(c) }));
    const ok = results.every((r) => r.ok);
    if (!ok) failed++;
    if (!ok && f.status === "verified") f.status = "failed";
    f.lastVerified = today;
    f.verification = { ok, text: "Tanzil (api.alquran.cloud) quran-simple-clean / quran-uthmani", results };
    writeFileSync(join(outDir, `${f.id}.json`), JSON.stringify(f.verification, null, 2));
    console.log(`${ok ? "✓" : "✗"} ${f.id}`);
    for (const r of results) console.log(`    ${r.ok ? "ok " : "HATA"} ${r.method} → ${JSON.stringify(r.got)}`);
  }
  writeFileSync(P.facts, JSON.stringify(db, null, 2) + "\n");
  return failed;
};

if (require.main === module) {
  const failed = verifyFacts(process.argv[2]);
  if (failed) {
    console.error(`${failed} kayıt doğrulanamadı.`);
    process.exit(1);
  }
}
