// Günlük senaryo yazarı (Claude API). Çıktı her zaman Script şemasına uyan JSON'dur.
// Dini içerikte yazar yalnızca doğrulanmış bilgi kaydını anlatır; ayet metnini yazmaz (Tanzil'den eklenir).
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { readFileSync } from "node:fs";
import { z } from "zod/v4";
import { Script } from "../../src/episode";
import type { DbRecord } from "./db";
import { P } from "./paths";
import type { Settings } from "./settings";

const client = () => {
  if (!process.env.ANTHROPIC_API_KEY) throw new Error("ANTHROPIC_API_KEY tanımlı değil (.env veya GitHub Secrets)");
  return new Anthropic();
};

const SCENE_GUIDE = `
Sahne görsel tipleri (visual.type):
- hook: ilk sahne. lines: 1-3 kısa satır (her satır ≤ 26 karakter, BÜYÜK HARF, Türkçe İ/I doğru), accent: vurgulanacak kelimeler. Ekrandaki kelimeler seslendirmedeki kelimelerle aynı olmalı (senkron için).
- streak: kopan alışkanlık zinciri. days (5-14), breakAt, label (≤ 60 karakter). Problem anlatmak için.
- phone: gerçek uygulama ekranı. screen: landing|welcome|know|routine|wake|struggle|why|planTop|planFull|city|checklist. scroll: [başlangıç, bitiş] 0-1 (planFull uzun bir sayfadır). headline ≤ 60 karakter. cards: telefondan fırlayan gerçek arayüz kartları (planHero|firstStep|features|yolun|why66|struggle|checklist|vakit), en fazla 2.
  Ekran içerikleri: landing=karşılama, welcome=isim, know=namazı ne kadar biliyorsun, routine=günlük düzen/mesai, wake=kalkış saati, struggle=en çok neyde zorlanıyorsun, why=neden başlamak istiyorsun, planTop=hazır plan (Bildiğini tazele, hemen başla; ilk adım: abdest almayı öğren), planFull=planın tamamı, city=şehir ve vakitler, checklist=plan hazırlanıyor listesi.
  Kartlar: planHero=plan özeti kartı, firstStep=ilk adımın (abdest dersi), features=planındaki kişisel öneriler, yolun=66 günlük yolun aşamaları, why66=neden 66 gün kartı, struggle=zorlandığın konular, checklist=hazırlanan plan maddeleri, vakit=şehre göre namaz vakitleri.
- stat: büyük sayı. value ≤ 6 karakter (ör. "66", "114"), label ≤ 60, sub ≤ 90.
- ayah: ayet kartı. ref "sure:ayet" (yalnızca izin verilen ayetler), words: [başlangıç, bitiş) kelime aralığı (en fazla 10 kelime), arabic: "" bırak, meaning: kısa Türkçe anlam özeti ≤ 170 karakter.
- mushaf: ayetin tamamını sayfa olarak gösterir. ref, arabic: "", caption ≤ 50.
- text: kicker ≤ 30, headline ≤ 60, sub ≤ 90.
- list: title ≤ 40, items: 2-4 madde (her biri ≤ 44).
- cta: reklamın son sahnesi. headline ≤ 46, sub ≤ 90, button ≤ 26.
- sources: dini bilgi videosunun son sahnesi. items: 1-4 kısa kaynak adı (≤ 90).
`;

const RULES_COMMON = `
Genel kurallar:
- Dil: doğal, sıcak, güven veren, akıcı Türkçe. Yargılayıcı, korkutucu veya suçlayıcı dil yok.
- vo (seslendirme) alanında sayıları yazıyla yaz ("altmış altı", "iki yüz seksen iki"). Kısaltma kullanma.
- Her sahnenin vo'su 1 cümle olsun (en fazla 16 kelime). Sahne sayısı 5-7.
- İlk sahne hook: ilk 2 saniyede merak uyandırmalı. Geçmişte kullanılan hook'lara benzememeli.
- caption: Instagram açıklaması (2-5 kısa paragraf), sonunda hashtag'ler YOK (ayrı alanda). hashtags: 5-10 adet, # ile.
`;

const history = (h: DbRecord[], kind: "ad" | "fact") =>
  h
    .filter((r) => r.kind === kind)
    .slice(-30)
    .map((r) => `- ${r.date} [${r.angle}] ${r.hook}`)
    .join("\n") || "(henüz yok)";

export const writeAd = async (angle: { id: string; title: string }, hist: DbRecord[], s: Settings) => {
  const A = JSON.parse(readFileSync(P.angles, "utf8")) as { productFacts: string[]; forbidden: string[] };
  const system = `Sen Sebat uygulaması için Instagram Reels reklamı yazan kıdemli bir kreatif direktör ve metin yazarısın.
Sebat hakkında BİLİNEN gerçekler (bunların dışında özellik uydurma):
${A.productFacts.map((x) => `- ${x}`).join("\n")}
Yasaklar:
${A.forbidden.map((x) => `- ${x}`).join("\n")}
${RULES_COMMON}
Reklam yapısı: hook → problem → Sebat'ın kişisel yaklaşımı (gerçek ekranlarla, en az 2 phone sahnesi) → fayda → CTA (son sahne cta).
Toplam seslendirme 45-58 kelime (video ${s.durations.ad.min}-${s.durations.ad.max} sn). music: "ad-reels" veya "ad-main".
${SCENE_GUIDE}`;
  const user = `Bugünkü reklam açısı: "${angle.title}" (angle alanına "${angle.id}" yaz, kind "ad").
Son 30 günün hook'ları (bunlara benzemeyen yeni bir hook ve farklı bir kurgu yaz):
${history(hist, "ad")}`;
  return generate(system, user, s);
};

export type FactRecord = {
  id: string;
  category: string;
  title: string;
  claim: string;
  refs?: string[];
  sources: { title: string; url: string; note: string }[];
  notes?: string;
  interpretiveNote?: string;
};

export const writeFact = async (fact: FactRecord, hist: DbRecord[], s: Settings) => {
  const system = `Sen Sebat'ın Instagram hesabı için kısa, doğru ve kaynaklı dini bilgi videoları yazan bir editörsün.
Doğruluk, dikkat çekicilikten önce gelir.
Kesin kurallar:
- YALNIZCA aşağıdaki doğrulanmış bilgi kaydındaki iddiayı anlat. Yeni bir bilgi, sayı, tarih, hadis veya yorum EKLEME.
- Ayet veya hadis UYDURMA. ayah/mushaf sahnelerinde sadece kayıttaki refs listesindeki ayetleri kullan, arabic alanını boş bırak.
- Kayıtta yoruma bağlı not varsa (interpretiveNote) ona uy: "kesin mucize" deme.
- Abartma ("inanılmaz", "bilim insanları şok oldu" gibi ifadeler yok).
- Son sahne sources olmalı; sources alanına kaydın kaynaklarını aynen kopyala ve caption'ın sonunda "Kaynaklar:" başlığıyla listele.
- factId alanına kaydın id'sini yaz, kind "fact", music "fact-calm".
${RULES_COMMON}
Toplam seslendirme 55-80 kelime (video ${s.durations.fact.min}-${s.durations.fact.max} sn).
${SCENE_GUIDE}`;
  const user = `Doğrulanmış bilgi kaydı:
${JSON.stringify(fact, null, 2)}

Son 30 günün dini bilgi hook'ları:
${history(hist, "fact")}`;
  return generate(system, user, s);
};

const generate = async (system: string, user: string, s: Settings) => {
  const res = await client().messages.parse({
    model: s.writer.model,
    max_tokens: 16000,
    output_config: { effort: s.writer.effort, format: zodOutputFormat(Script) },
    system,
    messages: [{ role: "user", content: user }],
  });
  if (res.stop_reason === "refusal") throw new Error("Yazar isteği reddetti (refusal)");
  if (!res.parsed_output) throw new Error(`Senaryo şemaya uymadı (stop_reason=${res.stop_reason})`);
  return res.parsed_output;
};

// İkinci göz: senaryoyu bilgi kaydına / ürün gerçeklerine göre denetler
const Review = z.object({
  ok: z.boolean(),
  issues: z.array(z.string()).describe("Her sorun için tek cümle. Sorun yoksa boş."),
});
export const reviewScript = async (script: Script, reference: string, s: Settings) => {
  const res = await client().messages.parse({
    model: s.writer.model,
    max_tokens: 8000,
    output_config: { effort: "high", format: zodOutputFormat(Review) },
    system:
      "Sen titiz bir yayın editörü ve doğruluk denetçisisin. Senaryodaki her iddiayı referansla karşılaştır. Referansta olmayan bir bilgi, sayı, ayet anlamı, abartılı veya gerçek dışı vaat, yargılayıcı dil, ya da 'kesin mucize' sunumu varsa ok=false ver ve sorunları listele.",
    messages: [{ role: "user", content: `REFERANS:\n${reference}\n\nSENARYO:\n${JSON.stringify(script, null, 2)}` }],
  });
  return res.parsed_output ?? { ok: false, issues: ["Denetim yanıtı okunamadı"] };
};
