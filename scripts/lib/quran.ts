// Kur'an metni: Tanzil (tanzil.net) metinleri, api.alquran.cloud üzerinden alınmış JSON.
// Ayet metinleri ASLA yapay zekâya yazdırılmaz; videoya her zaman buradan girer.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { P } from "./paths";

type Ayah = { number: number; text: string; numberInSurah: number; page?: number; juz?: number };
type Surah = { number: number; name: string; englishName: string; ayahs: Ayah[] };
const cache: Record<string, Surah[]> = {};

export type Edition = "quran-uthmani" | "quran-simple-clean";
export const surahs = (ed: Edition): Surah[] => {
  if (!cache[ed]) cache[ed] = JSON.parse(readFileSync(join(P.quran, `${ed}.json`), "utf8")).data.surahs;
  return cache[ed];
};

const BASMALA_WORDS = 4;
// Bu veri setinde 1. ayetlerin başına besmele eklenmiş (Fâtiha ve Tevbe hariç) — ayırıyoruz.
export const ayahText = (ref: string, ed: Edition = "quran-uthmani") => {
  const [s, a] = ref.split(":").map(Number);
  const su = surahs(ed)[s - 1];
  const ay = su?.ayahs[a - 1];
  if (!ay) throw new Error(`Ayet bulunamadı: ${ref}`);
  let t = ay.text.replace(/^﻿/, "").trim();
  if (a === 1 && s !== 1 && s !== 9) {
    const parts = t.split(/\s+/);
    t = parts.slice(BASMALA_WORDS).join(" ");
  }
  return { text: t, page: ay.page, juz: ay.juz };
};

// Kelimeler (durak işaretleri gibi yalnız işaretlerden oluşan parçalar hariç)
export const isWord = (w: string) => /[ء-يٱ-ۓ]/.test(w);
export const words = (text: string) => text.split(/\s+/).filter(isWord);
export const letters = (text: string) => (text.match(/[ء-يٱ]/g) ?? []).length;

// Ayetin [i, j) kelime aralığı — durak işaretleri metinde korunur
export const ayahSlice = (ref: string, range?: number[]) => {
  const full = ayahText(ref).text;
  if (!range) return full;
  const toks = full.split(/\s+/);
  const out: string[] = [];
  let k = 0;
  for (const t of toks) {
    if (isWord(t)) {
      if (k >= range[0] && k < range[1]) out.push(t);
      k++;
    } else if (k > range[0] && k <= range[1] && out.length) out.push(t);
  }
  // sonda kalan tek durak işaretini at
  while (out.length && !isWord(out[out.length - 1])) out.pop();
  return out.join(" ");
};

export const allAyahs = (ed: Edition = "quran-simple-clean") => {
  const out: { ref: string; s: number; a: number; text: string; page?: number }[] = [];
  for (const su of surahs(ed))
    for (const ay of su.ayahs) {
      const ref = `${su.number}:${ay.numberInSurah}`;
      out.push({ ref, s: su.number, a: ay.numberInSurah, text: ayahText(ref, ed).text, page: ay.page });
    }
  return out;
};

// "Allah" kelimesini kelime düzeyinde say (ön ekler: و ف ب ل ت أ; "Allahümme" dahil).
// Alt dizi araması yanlıştır: "اللهب" (alev) ve "للهدى" (hidayet için) da "الله" içerir.
export const ALLAH_WORD = /^[وفبلتأ]{0,3}(الله|لله)م?$/;
export const allahCount = (text: string) => text.split(/\s+/).filter((w) => ALLAH_WORD.test(w)).length;
