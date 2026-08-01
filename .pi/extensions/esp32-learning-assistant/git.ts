import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { relative } from "node:path";
import type { ExperimentInfo, GitSnapshot } from "./types.ts";

export type GitExec = (args: string[], cwd: string) => Promise<string>;

function slash(path: string): string {
  return path.replaceAll("\\", "/");
}

function parsePorcelain(output: string): Array<{ status: string; path: string }> {
  return output.split(/\r?\n/).filter(Boolean).map((line) => {
    const status = line.slice(0, 2);
    const raw = line.slice(3);
    const path = raw.includes(" -> ") ? raw.split(" -> ").at(-1)! : raw;
    return { status, path: path.replace(/^"|"$/g, "") };
  });
}

async function fingerprint(root: string, status: string, path: string): Promise<string> {
  try {
    const content = await readFile(`${root}/${path}`);
    return `${status}:${createHash("sha256").update(content).digest("hex")}`;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return `${status}:deleted`;
    throw error;
  }
}

async function captureFiles(
  repoRoot: string,
  experiment: ExperimentInfo,
  execGit: GitExec,
): Promise<Record<string, string>> {
  const experimentPath = slash(relative(repoRoot, experiment.directory));
  const output = await execGit([
    "status",
    "--porcelain=v1",
    "--untracked-files=all",
    "--",
    experimentPath,
  ], repoRoot);
  const files: Record<string, string> = {};
  for (const item of parsePorcelain(output)) {
    files[slash(item.path)] = await fingerprint(repoRoot, item.status, slash(item.path));
  }
  return files;
}

export async function captureGitSnapshot(
  repoRoot: string,
  experiment: ExperimentInfo,
  execGit: GitExec,
  now: () => Date = () => new Date(),
): Promise<GitSnapshot> {
  return { capturedAt: now().toISOString(), files: await captureFiles(repoRoot, experiment, execGit) };
}

export async function diffGitSnapshot(
  repoRoot: string,
  experiment: ExperimentInfo,
  before: GitSnapshot,
  execGit: GitExec,
): Promise<{ changedDuringSession: string[]; preExisting: string[] }> {
  const after = await captureFiles(repoRoot, experiment, execGit);
  const paths = new Set([...Object.keys(before.files), ...Object.keys(after)]);
  const changedDuringSession = [...paths].filter((path) => before.files[path] !== after[path]).sort();
  return {
    changedDuringSession,
    preExisting: Object.keys(before.files).sort(),
  };
}
