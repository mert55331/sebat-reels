// Meta'nın resmî Instagram Graph API'si ile Reels paylaşımı.
// İki yol desteklenir:
//  A) Facebook Login for Business (host: graph.facebook.com) → MP4 doğrudan yüklenir (resumable upload), barındırma gerekmez.
//  B) Instagram Login (host: graph.instagram.com) → Meta yalnızca herkese açık bir video_url kabul eder (VIDEO_PUBLIC_URL_BASE gerekir).
// Kullanıcı adı/şifre ile tarayıcı botu KULLANILMAZ.
import { existsSync, readFileSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ffmpeg } from "./media";

// Instagram Reels yükleme şartları: AAC ses ≤128 kbps, 48 kHz; "moov" dizini dosyanın başında (faststart).
// Görüntü yeniden kodlanmaz (kalite kaybı yok), yalnızca ses yeniden kodlanır ve dosya yeniden paketlenir.
export const prepareForInstagram = (file: string) => {
  const out = join(tmpdir(), `ig-${Date.now()}-${file.split(/[\/]/).pop()}`);
  const r = ffmpeg(["-v", "error", "-y", "-i", file, "-c:v", "copy", "-c:a", "aac", "-b:a", "128k", "-ar", "48000", "-ac", "2", "-movflags", "+faststart", out]);
  if (r.code !== 0 || !existsSync(out)) {
    console.log(`! Instagram için hazırlama başarısız, özgün dosya yüklenecek: ${r.err.slice(0, 200)}`);
    return file;
  }
  return out;
};

export type IgConfig = { userId: string; token: string; version: string; host: string; publicBase?: string };

export const igConfig = (): IgConfig => {
  const userId = process.env.IG_USER_ID ?? "";
  const token = process.env.IG_ACCESS_TOKEN ?? "";
  if (!userId || !token) throw new Error("IG_USER_ID / IG_ACCESS_TOKEN tanımlı değil (docs/INSTAGRAM.md)");
  return {
    userId,
    token,
    version: process.env.IG_GRAPH_VERSION || "v23.0",
    host: process.env.IG_API_HOST || "graph.facebook.com",
    publicBase: process.env.VIDEO_PUBLIC_URL_BASE || undefined,
  };
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export class IgError extends Error {
  constructor(
    msg: string,
    public retryable: boolean,
  ) {
    super(msg);
  }
}

const call = async (c: IgConfig, method: "GET" | "POST", path: string, params: Record<string, string> = {}) => {
  const url = new URL(`https://${c.host}/${c.version}/${path}`);
  const body = new URLSearchParams({ ...params, access_token: c.token });
  const r =
    method === "GET"
      ? await fetch(`${url}?${body}`)
      : await fetch(url, { method: "POST", body, headers: { "Content-Type": "application/x-www-form-urlencoded" } });
  const j = (await r.json().catch(() => ({}))) as { error?: { message: string; code: number; is_transient?: boolean } } & Record<string, unknown>;
  if (!r.ok || j.error) {
    const e = j.error;
    // 4/17/32/613 = hız sınırı, 1/2 = geçici hata, 5xx = sunucu
    const retryable = r.status >= 500 || !!e?.is_transient || [1, 2, 4, 17, 32, 613].includes(e?.code ?? -1);
    throw new IgError(`Instagram API ${r.status}: ${e?.message ?? JSON.stringify(j).slice(0, 200)} (code ${e?.code})`, retryable);
  }
  return j;
};

// Hesap türü ve izin kontrolü (kurulum doğrulaması)
export const checkAccount = async (c = igConfig()) => {
  const me = await call(c, "GET", c.userId, { fields: "id,username,name,media_count" });
  const limit = await call(c, "GET", `${c.userId}/content_publishing_limit`, { fields: "config,quota_usage" }).catch((e) => ({ error: String(e) }));
  return { me, limit };
};

export const publishReel = async (
  file: string,
  caption: string,
  onStep: (s: { containerId?: string; step: string }) => void = () => {},
  c = igConfig(),
) => {
  // 1) Medya container'ı oluştur
  let containerId: string;
  if (c.host === "graph.facebook.com" && !c.publicBase) {
    const j = await call(c, "POST", `${c.userId}/media`, { media_type: "REELS", upload_type: "resumable", caption, share_to_feed: "true" });
    containerId = String(j.id);
    onStep({ containerId, step: "container" });
    // 2) MP4'ü doğrudan yükle
    const upFile = prepareForInstagram(file);
    const size = statSync(upFile).size;
    const up = await fetch(`https://rupload.facebook.com/ig-api-upload/${c.version}/${containerId}`, {
      method: "POST",
      headers: { Authorization: `OAuth ${c.token}`, offset: "0", file_size: String(size) },
      body: readFileSync(upFile),
    });
    const uj = (await up.json().catch(() => ({}))) as { success?: boolean; debug_info?: { message?: string } };
    // Meta bazen geçici "ProcessingFailedError" döner; yeni container ile tekrar denenir
    if (!up.ok || !uj.success) throw new IgError(`Video yüklenemedi (${up.status}): ${JSON.stringify(uj).slice(0, 200)}`, true);
    onStep({ containerId, step: "uploaded" });
  } else {
    if (!c.publicBase) throw new IgError("graph.instagram.com için VIDEO_PUBLIC_URL_BASE (herkese açık video adresi) gerekli", false);
    const videoUrl = `${c.publicBase.replace(/\/$/, "")}/${file.split(/[\\/]/).pop()}`;
    const j = await call(c, "POST", `${c.userId}/media`, { media_type: "REELS", video_url: videoUrl, caption, share_to_feed: "true" });
    containerId = String(j.id);
    onStep({ containerId, step: "container" });
  }

  // 3) Hazır olana kadar bekle (Meta: dakikada bir, en fazla ~5 dk önerir; render uzun sürebildiği için 10 dk)
  let status = "IN_PROGRESS";
  for (let i = 0; i < 20 && status === "IN_PROGRESS"; i++) {
    await sleep(30_000);
    const s = await call(c, "GET", containerId, { fields: "status_code,status" });
    status = String(s.status_code);
    onStep({ containerId, step: `status:${status}` });
  }
  if (status !== "FINISHED") throw new IgError(`Container hazır olmadı: ${status}`, status === "IN_PROGRESS");

  // 4) Yayınla
  const pub = await call(c, "POST", `${c.userId}/media_publish`, { creation_id: containerId });
  const mediaId = String(pub.id);
  const info = await call(c, "GET", mediaId, { fields: "permalink,timestamp" }).catch(() => ({}) as Record<string, unknown>);
  return { containerId, mediaId, permalink: (info.permalink as string) ?? "", publishedAt: (info.timestamp as string) ?? new Date().toISOString() };
};

// Yarım kalan bir denemenin container'ı zaten yayınlanmış mı? (çift paylaşımı önler)
export const containerStatus = async (containerId: string, c = igConfig()) =>
  String((await call(c, "GET", containerId, { fields: "status_code" })).status_code);
