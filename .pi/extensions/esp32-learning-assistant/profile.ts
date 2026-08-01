import { readFile, rename } from "node:fs/promises";
import { dirname, join } from "node:path";
import { atomicWriteText } from "./state.ts";
import type { LearnerProfile, LearningRoadmap } from "./types.ts";

const tagRules: Array<[string, RegExp]> = [
  ["freertos", /freertos|rtos|多任务|任务调度/i],
  ["internals", /底层|原理|寄存器|内核|internals?/i],
  ["low-power", /低功耗|睡眠|电池|power/i],
  ["interrupts", /中断|interrupt/i],
  ["timing", /定时|时序|timer|timing/i],
  ["gpio", /gpio|引脚|按键/i],
  ["sensors", /传感器|采集|sensor|adc/i],
  ["networking", /wifi|蓝牙|网络|mqtt|http/i],
  ["applications", /项目|应用|application/i],
];

export function extractFocusTags(goal: string): string[] {
  const tags = tagRules.filter(([, rule]) => rule.test(goal)).map(([tag]) => tag);
  return tags.length ? tags : ["foundations"];
}

export function createProfile(goal: string, now = new Date().toISOString()): LearnerProfile {
  return { schemaVersion: 1, goal: goal.trim(), focusTags: extractFocusTags(goal), updatedAt: now };
}

async function loadJson<T>(path: string, fallback: T, kind: string): Promise<T> {
  try {
    return JSON.parse(await readFile(path, "utf8")) as T;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return fallback;
    if (error instanceof SyntaxError) {
      const backup = join(dirname(path), `${kind}.corrupt-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
      await rename(path, backup);
      throw new Error(`${kind} is corrupt; backup created at ${backup}`);
    }
    throw error;
  }
}

export async function loadProfile(root: string): Promise<LearnerProfile> {
  const profile = await loadJson(join(root, "learning", "profile.json"), createProfile(""), "profile");
  if (profile.schemaVersion !== 1) throw new Error("Unsupported profile schema");
  return profile;
}

export async function saveProfile(root: string, profile: LearnerProfile): Promise<void> {
  await atomicWriteText(join(root, "learning", "profile.json"), `${JSON.stringify(profile, null, 2)}\n`);
}

export async function loadPersonalizedRoadmap(root: string, base: LearningRoadmap): Promise<LearningRoadmap> {
  const roadmap = await loadJson(join(root, "learning", "roadmap.json"), base, "roadmap");
  if (roadmap.schemaVersion !== 1) throw new Error("Unsupported roadmap schema");
  return roadmap;
}

export async function savePersonalizedRoadmap(root: string, roadmap: LearningRoadmap): Promise<void> {
  await atomicWriteText(join(root, "learning", "roadmap.json"), `${JSON.stringify(roadmap, null, 2)}\n`);
}
