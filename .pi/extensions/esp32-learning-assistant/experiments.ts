import { access, readFile, readdir } from "node:fs/promises";
import { isAbsolute, join, relative, resolve, sep } from "node:path";
import type { ExperimentInfo } from "./types.ts";

export const REQUIRED_FILES = [
  "platformio.ini",
  "wokwi.toml",
  "diagram.json",
  join("src", "main.cpp"),
  "README.md",
] as const;

function parseTitle(readme: string, key: string): string {
  const heading = readme.match(/^#\s+(.+)$/m)?.[1]?.trim();
  if (!heading) return key;
  const stripped = heading.replace(/^实验\s*\d+\s*[：:—-]?\s*/, "").trim();
  return stripped || key;
}

function parseKnowledgePoints(readme: string): string[] {
  const line = readme.match(/^\*\*知识点\*\*\s*[：:]\s*(.+)$/m)?.[1];
  if (!line) return [];
  return line
    .split(/[、,，]/)
    .map((value) => value.trim())
    .filter(Boolean);
}

async function readRootKnowledge(root: string): Promise<Map<string, string[]>> {
  const result = new Map<string, string[]>();
  try {
    const readme = await readFile(join(root, "README.md"), "utf8");
    for (const line of readme.split(/\r?\n/)) {
      const cells = line.split("|").map((cell) => cell.trim());
      const match = cells[1]?.match(/experiments\/(\d{2}-[^)]+)/);
      if (!match || !cells[3]) continue;
      result.set(
        match[1],
        cells[3].split(/[、,，]/).map((value) => value.trim()).filter(Boolean),
      );
    }
  } catch {
    return result;
  }
  return result;
}

export async function discoverExperiments(root: string): Promise<ExperimentInfo[]> {
  const experimentsRoot = join(root, "experiments");
  const entries = await readdir(experimentsRoot, { withFileTypes: true });
  const fallbackKnowledge = await readRootKnowledge(root);
  const result: ExperimentInfo[] = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const match = entry.name.match(/^(\d{2})-(.+)$/);
    if (!match) continue;
    const directory = join(experimentsRoot, entry.name);
    const missingFiles: string[] = [];
    for (const required of REQUIRED_FILES) {
      try {
        await access(join(directory, required));
      } catch {
        missingFiles.push(required.replaceAll("\\", "/"));
      }
    }

    let readme = "";
    try {
      readme = await readFile(join(directory, "README.md"), "utf8");
    } catch {
      // Missing README is already reported above.
    }
    const parsedKnowledge = parseKnowledgePoints(readme);
    result.push({
      id: Number(match[1]),
      key: entry.name,
      title: parseTitle(readme, entry.name),
      directory,
      knowledgePoints: parsedKnowledge.length ? parsedKnowledge : (fallbackKnowledge.get(entry.name) ?? []),
      missingFiles,
    });
  }

  return result.sort((a, b) => a.id - b.id || a.key.localeCompare(b.key));
}

export function resolveExperiment(items: ExperimentInfo[], input: string): ExperimentInfo | undefined {
  const normalized = input.trim().toLowerCase();
  if (!normalized) return undefined;
  const numeric = Number(normalized);
  return items.find((item) => item.key.toLowerCase() === normalized)
    ?? (Number.isInteger(numeric) ? items.find((item) => item.id === numeric) : undefined);
}

export function experimentFromCwd(items: ExperimentInfo[], cwd: string): ExperimentInfo | undefined {
  const absolute = resolve(cwd);
  return items.find((item) => {
    const rel = relative(resolve(item.directory), absolute);
    return rel === "" || (!rel.startsWith(`..${sep}`) && rel !== ".." && !isAbsolute(rel));
  });
}

export function experimentFromChangedPaths(
  items: ExperimentInfo[],
  changedPaths: string[],
): ExperimentInfo | undefined {
  const keys = new Set<string>();
  for (const rawPath of changedPaths) {
    const normalized = rawPath.replaceAll("\\", "/").replace(/^\.\//, "");
    const match = normalized.match(/^experiments\/(\d{2}-[^/]+)(?:\/|$)/);
    if (match && items.some((item) => item.key === match[1])) keys.add(match[1]);
  }
  return keys.size === 1 ? items.find((item) => item.key === [...keys][0]) : undefined;
}

export async function loadExperimentContext(info: ExperimentInfo): Promise<{
  readme: string;
  source: string;
  diagram: string;
}> {
  if (info.missingFiles.length) {
    throw new Error(`Experiment ${info.key} is incomplete: ${info.missingFiles.join(", ")}`);
  }
  const [readme, source, diagram] = await Promise.all([
    readFile(join(info.directory, "README.md"), "utf8"),
    readFile(join(info.directory, "src", "main.cpp"), "utf8"),
    readFile(join(info.directory, "diagram.json"), "utf8"),
  ]);
  return { readme, source, diagram };
}
