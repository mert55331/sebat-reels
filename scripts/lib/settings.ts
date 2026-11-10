import { readFileSync } from "node:fs";
import { P } from "./paths";

export type Settings = {
  timezone: string;
  slots: { id: string; kind: "ad" | "fact"; publishAt: string; label: string }[];
  publishing: { enabled: boolean; requireApproval: boolean; maxAttempts: number };
  voice: { voiceId: string; model: string };
  writer: { mode?: "queue" | "claude"; model: string; effort: "low" | "medium" | "high" | "xhigh" | "max" };
  avoidRepeatDays: number;
  durations: Record<"ad" | "fact", { min: number; max: number }>;
};
export const loadSettings = (): Settings => JSON.parse(readFileSync(P.settings, "utf8"));
