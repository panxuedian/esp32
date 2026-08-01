import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import type {
  ActiveSession,
  ExperimentInfo,
  ExperimentProgress,
  LearningProgress,
} from "./types.ts";

const progressPath = (root: string) => join(root, "learning", "progress.json");
const draftPath = (root: string) => join(root, ".pi", "learning-assistant", "active-session.json");

export class ProgressCorruptError extends Error {
  readonly backupPath: string;

  constructor(backupPath: string) {
    super(`Learning progress is corrupt; backup created at ${backupPath}`);
    this.name = "ProgressCorruptError";
    this.backupPath = backupPath;
  }
}

function initialExperiment(experiment: ExperimentInfo): ExperimentProgress {
  return {
    status: "unassessed",
    mastery: null,
    lastStudiedAt: null,
    sessionCount: 0,
    build: "unknown",
    simulation: "not_checked",
    knowledgePoints: [...experiment.knowledgePoints],
  };
}

export function createInitialProgress(
  experiments: ExperimentInfo[],
  now: string,
): LearningProgress {
  return {
    schemaVersion: 1,
    updatedAt: now,
    experiments: Object.fromEntries(
      experiments.filter((item) => item.missingFiles.length === 0).map((item) => [item.key, initialExperiment(item)]),
    ),
    recentSessions: [],
  };
}

export async function atomicWriteText(path: string, content: string): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  const temporary = `${path}.${process.pid}.${Date.now()}.tmp`;
  await writeFile(temporary, content, "utf8");
  try {
    await rename(temporary, path);
  } catch (error) {
    await rm(temporary, { force: true });
    throw error;
  }
}

function parseProgress(text: string): LearningProgress {
  const value = JSON.parse(text) as Partial<LearningProgress>;
  if (value.schemaVersion !== 1) {
    throw new Error(`Unsupported learning progress schema: ${String(value.schemaVersion)}`);
  }
  if (!value.experiments || typeof value.experiments !== "object") {
    throw new Error("Learning progress is missing experiments");
  }
  return {
    schemaVersion: 1,
    updatedAt: typeof value.updatedAt === "string" ? value.updatedAt : new Date(0).toISOString(),
    experiments: value.experiments,
    recentSessions: Array.isArray(value.recentSessions) ? value.recentSessions : [],
  };
}

export async function loadProgress(
  root: string,
  experiments: ExperimentInfo[],
): Promise<LearningProgress> {
  const path = progressPath(root);
  let text: string;
  try {
    text = await readFile(path, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return createInitialProgress(experiments, new Date().toISOString());
    }
    throw error;
  }

  let progress: LearningProgress;
  try {
    progress = parseProgress(text);
  } catch (error) {
    if (error instanceof SyntaxError) {
      const stamp = new Date().toISOString().replace(/[:.]/g, "-");
      const backup = join(dirname(path), `progress.corrupt-${stamp}.json`);
      await rename(path, backup);
      throw new ProgressCorruptError(backup);
    }
    throw error;
  }

  for (const experiment of experiments) {
    if (experiment.missingFiles.length === 0 && !progress.experiments[experiment.key]) {
      progress.experiments[experiment.key] = initialExperiment(experiment);
    }
  }
  return progress;
}

export async function saveProgress(root: string, progress: LearningProgress): Promise<void> {
  if (progress.schemaVersion !== 1) throw new Error("Only learning progress schema 1 can be saved");
  await atomicWriteText(progressPath(root), `${JSON.stringify(progress, null, 2)}\n`);
}

function parseDraft(text: string): ActiveSession {
  const value = JSON.parse(text) as Partial<ActiveSession>;
  if (value.schemaVersion !== 1 || typeof value.experimentKey !== "string") {
    throw new Error("Unsupported or invalid active learning session");
  }
  return value as ActiveSession;
}

export async function loadDraft(root: string): Promise<ActiveSession | null> {
  try {
    return parseDraft(await readFile(draftPath(root), "utf8"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

export async function saveDraft(root: string, draft: ActiveSession): Promise<void> {
  await atomicWriteText(draftPath(root), `${JSON.stringify(draft, null, 2)}\n`);
}

export async function deleteDraft(root: string): Promise<void> {
  await rm(draftPath(root), { force: true });
}

export function validateMastery(value: number): number {
  if (!Number.isInteger(value)) throw new Error("Mastery must be an integer");
  if (value < 0 || value > 5) throw new Error("Mastery must be between 0 and 5");
  return value;
}
