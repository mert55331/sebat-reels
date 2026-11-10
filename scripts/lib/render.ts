// Remotion ile MP4 (1080x1920, H.264 + AAC) render ve kontrol kareleri
import { bundle } from "@remotion/bundler";
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import type { Episode } from "../../src/episode";
import { buildTiming } from "../../src/timing";
import { P } from "./paths";

let served: string | null = null;
const serveUrl = async () => {
  if (!served) served = await bundle({ entryPoint: join(P.root, "src", "index.ts"), publicDir: P.public });
  return served;
};

const gl = process.platform === "linux" ? "swangle" : "angle";

export const renderEpisode = async (ep: Episode, outFile: string, onProgress?: (p: number) => void) => {
  const url = await serveUrl();
  const inputProps = { episode: ep };
  const comp = await selectComposition({ serveUrl: url, id: "Reel", inputProps });
  await renderMedia({
    composition: comp,
    serveUrl: url,
    codec: "h264",
    audioCodec: "aac",
    crf: 18,
    pixelFormat: "yuv420p",
    colorSpace: "bt709",
    audioBitrate: "192k",
    imageFormat: "jpeg",
    jpegQuality: 92,
    outputLocation: outFile,
    inputProps,
    chromiumOptions: { gl },
    concurrency: process.env.RENDER_CONCURRENCY ? Number(process.env.RENDER_CONCURRENCY) : null,
    onProgress: ({ progress }) => onProgress?.(progress),
  });
};

// Her sahnenin ortasından bir kare (görsel kontrol + önizleme için)
export const renderStills = async (ep: Episode, dir: string) => {
  const url = await serveUrl();
  const inputProps = { episode: ep };
  const comp = await selectComposition({ serveUrl: url, id: "Reel", inputProps });
  mkdirSync(dir, { recursive: true });
  const T = buildTiming(ep);
  const files: string[] = [];
  for (const s of T.scenes) {
    const frame = Math.min(T.total - 1, s.from + Math.round(s.dur * 0.72));
    const out = join(dir, `sahne-${String(s.index + 1).padStart(2, "0")}.jpg`);
    await renderStill({ composition: comp, serveUrl: url, frame, output: out, inputProps, imageFormat: "jpeg", jpegQuality: 80, chromiumOptions: { gl } });
    files.push(out);
  }
  return files;
};
