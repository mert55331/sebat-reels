// ElevenLabs Türkçe seslendirme — kelime zamanlarıyla (altyazı senkronu için)
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import type { Word } from "../../src/episode";

const KEY = () => {
  const k = process.env.ELEVENLABS_API_KEY;
  if (!k) throw new Error("ELEVENLABS_API_KEY tanımlı değil (.env veya GitHub Secrets)");
  return k;
};

const toWords = (c: string[], s: number[], e: number[]): Word[] => {
  const out: Word[] = [];
  let cur: Word | null = null;
  c.forEach((ch, i) => {
    if (/\s/.test(ch)) {
      if (cur) out.push(cur);
      cur = null;
      return;
    }
    if (!cur) cur = { text: "", start: s[i], end: e[i] };
    cur.text += ch;
    cur.end = e[i];
  });
  if (cur) out.push(cur);
  return out;
};

const fetchRetry = async (url: string, init: RequestInit, tries = 4): Promise<Response> => {
  for (let i = 0; ; i++) {
    const r = await fetch(url, init).catch((e) => ({ ok: false, status: 0, text: async () => String(e) }) as unknown as Response);
    if (r.ok || i >= tries - 1 || (r.status >= 400 && r.status < 429 && r.status !== 408)) return r;
    await new Promise((res) => setTimeout(res, 2000 * 2 ** i));
  }
};

export const speak = async (opts: {
  text: string;
  out: string; // mp3 yolu
  voiceId: string;
  model: string;
  prev?: string;
  next?: string;
  style?: { speed: number; style: number; stability: number };
}): Promise<{ duration: number; words: Word[]; lead: number }> => {
  const r = await fetchRetry(`https://api.elevenlabs.io/v1/text-to-speech/${opts.voiceId}/with-timestamps?output_format=mp3_44100_128`, {
    method: "POST",
    headers: { "xi-api-key": KEY(), "Content-Type": "application/json" },
    body: JSON.stringify({
      text: opts.text,
      model_id: opts.model,
      language_code: "tr",
      previous_text: opts.prev,
      next_text: opts.next,
      voice_settings: { stability: opts.style?.stability ?? 0.6, similarity_boost: 0.8, style: opts.style?.style ?? 0.25, use_speaker_boost: true, speed: opts.style?.speed ?? 1.1 },
    }),
  });
  if (!r.ok) throw new Error(`ElevenLabs TTS ${r.status}: ${(await r.text()).slice(0, 300)}`);
  const d = (await r.json()) as {
    audio_base64: string;
    alignment: { characters: string[]; character_start_times_seconds: number[]; character_end_times_seconds: number[] };
  };
  mkdirSync(dirname(opts.out), { recursive: true });
  writeFileSync(opts.out, Buffer.from(d.audio_base64, "base64"));
  const a = d.alignment;
  const words = toWords(a.characters, a.character_start_times_seconds, a.character_end_times_seconds);
  // Baştaki sessizliği zaman çizelgesinde telafi et
  const t0 = words[0]?.start ?? 0;
  const shifted = words.map((w) => ({ ...w, start: w.start - t0, end: w.end - t0 }));
  return { duration: (words[words.length - 1]?.end ?? 1) - t0, words: shifted, lead: t0 };
};

// Lisanslı müzik üretimi (Eleven Music). Yalnızca kütüphanede parça yoksa bir kez çalıştırılır.
export const makeMusic = async (prompt: string, seconds: number, out: string) => {
  const r = await fetchRetry("https://api.elevenlabs.io/v1/music?output_format=mp3_44100_128", {
    method: "POST",
    headers: { "xi-api-key": KEY(), "Content-Type": "application/json" },
    body: JSON.stringify({ prompt, music_length_ms: seconds * 1000, force_instrumental: true }),
  });
  if (!r.ok) throw new Error(`Eleven Music ${r.status}: ${(await r.text()).slice(0, 300)}`);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, Buffer.from(await r.arrayBuffer()));
};
