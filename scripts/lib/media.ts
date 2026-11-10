// Remotion'un kendi ffmpeg/ffprobe ikilileri (ayrıca FFmpeg kurmaya gerek yok)
import { spawnSync } from "node:child_process";
import { P } from "./paths";

const npx = process.platform === "win32" ? "npx.cmd" : "npx";
const run = (tool: "ffmpeg" | "ffprobe", args: string[]) => {
  const r = spawnSync(npx, ["remotion", tool, ...args], { cwd: P.root, encoding: "utf8", shell: process.platform === "win32", maxBuffer: 64 * 1024 * 1024 });
  return { code: r.status ?? 1, out: r.stdout ?? "", err: r.stderr ?? "" };
};
export const ffprobe = (args: string[]) => run("ffprobe", args);
export const ffmpeg = (args: string[]) => run("ffmpeg", args);

// Videonun tüm karelerini küçük gri tonlamalı ham görüntü olarak al (siyah/donma analizi için)
export const grayFrames = (file: string, w = 36, h = 64) => {
  const r = spawnSync(npx, ["remotion", "ffmpeg", "-v", "error", "-i", file, "-an", "-vf", `scale=${w}:${h},format=gray`, "-c:v", "rawvideo", "-f", "image2pipe", "-"], {
    cwd: P.root,
    shell: process.platform === "win32",
    maxBuffer: 512 * 1024 * 1024,
  });
  const buf = r.stdout as Buffer;
  const size = w * h;
  const frames: Uint8Array[] = [];
  for (let i = 0; i + size <= buf.length; i += size) frames.push(buf.subarray(i, i + size));
  return frames;
};
