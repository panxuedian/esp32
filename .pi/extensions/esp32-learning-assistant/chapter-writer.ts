import { createHash } from "node:crypto";
import { access, mkdir, readFile, readdir, rm } from "node:fs/promises";
import { join } from "node:path";
import { atomicWriteText } from "./state.ts";
import type { ChapterProposal, LearningRoadmap, RoadmapNode } from "./types.ts";

export interface ChapterBase {
  rootReadmeHash: string;
  experimentsReadmeHash: string;
  roadmapHash: string;
}
export interface AppliedChapter { experimentKey: string; directory: string; roadmap: LearningRoadmap }

const hash = (text: string) => createHash("sha256").update(text).digest("hex");

export function nextExperimentId(keys: string[]): number {
  const maximum = Math.max(0, ...keys.map((key) => Number(key.match(/^(\d{2})-/)?.[1] ?? 0)));
  if (maximum >= 99) throw new Error("No two-digit experiment IDs remain");
  return maximum + 1;
}

export async function captureChapterBase(root: string): Promise<ChapterBase> {
  const [rootReadme, experimentsReadme, roadmap] = await Promise.all([
    readFile(join(root, "README.md"), "utf8"),
    readFile(join(root, "experiments", "README.md"), "utf8"),
    readFile(join(root, "learning", "roadmap.json"), "utf8"),
  ]);
  return { rootReadmeHash: hash(rootReadme), experimentsReadmeHash: hash(experimentsReadme), roadmapHash: hash(roadmap) };
}

function insertRootIndex(text: string, key: string, proposal: ChapterProposal): string {
  if (text.includes(`experiments/${key}`)) throw new Error(`Root README already contains ${key}`);
  const lines = text.split(/\r?\n/);
  const index = lines.reduce((last, line, i) => line.startsWith("| [experiments/") ? i : last, -1);
  if (index < 0) throw new Error("Root README experiment table anchor is missing");
  lines.splice(index + 1, 0, `| [experiments/${key}](experiments/${key}) | ${proposal.title} | ${proposal.concepts.join("、")} |`);
  return `${lines.join("\n").trimEnd()}\n`;
}

function insertExperimentIndex(text: string, key: string, proposal: ChapterProposal): string {
  if (text.includes(`**${key}**`)) throw new Error(`Experiments README already contains ${key}`);
  const lines = text.split(/\r?\n/);
  const index = lines.reduce((last, line, i) => line.startsWith("- **") ? i : last, -1);
  if (index < 0) throw new Error("Experiments README list anchor is missing");
  lines.splice(index + 1, 0, `- **${key}** - ${proposal.title}（${proposal.concepts.join("、")}）`);
  return `${lines.join("\n").trimEnd()}\n`;
}

function addRoadmapNode(roadmap: LearningRoadmap, key: string, proposal: ChapterProposal): LearningRoadmap {
  if (roadmap.nodes.some((node) => node.id === proposal.slug)) throw new Error(`Roadmap already contains ${proposal.slug}`);
  const node: RoadmapNode = { id: proposal.slug, title: proposal.title, phase: proposal.phase, prerequisites: [...proposal.prerequisites], concepts: [...proposal.concepts], tags: [...proposal.tags], experimentKey: key, source: "ai" };
  const nodes = [...roadmap.nodes];
  const after = proposal.routeAfter ? nodes.findIndex((item) => item.id === proposal.routeAfter) : -1;
  nodes.splice(after >= 0 ? after + 1 : nodes.length, 0, node);
  return { ...roadmap, nodes };
}

async function exists(path: string): Promise<boolean> {
  try { await access(path); return true; } catch { return false; }
}

export async function applyChapterProposal(root: string, proposal: ChapterProposal, base: ChapterBase): Promise<AppliedChapter> {
  const [rootReadme, experimentsReadme, roadmapText, entries] = await Promise.all([
    readFile(join(root, "README.md"), "utf8"),
    readFile(join(root, "experiments", "README.md"), "utf8"),
    readFile(join(root, "learning", "roadmap.json"), "utf8"),
    readdir(join(root, "experiments"), { withFileTypes: true }),
  ]);
  if (hash(rootReadme) !== base.rootReadmeHash || hash(experimentsReadme) !== base.experimentsReadmeHash || hash(roadmapText) !== base.roadmapHash) throw new Error("Repository indexes changed after proposal generation");
  const id = nextExperimentId(entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name));
  const number = String(id).padStart(2, "0");
  const experimentKey = `${number}-${proposal.slug}`;
  const directory = join(root, "experiments", experimentKey);
  if (await exists(directory)) throw new Error(`Destination already exists: ${experimentKey}`);
  const substitute = (text: string) => text.replace(/\bNN\b/g, number);
  const roadmap = addRoadmapNode(JSON.parse(roadmapText) as LearningRoadmap, experimentKey, proposal);
  const nextRootReadme = insertRootIndex(rootReadme, experimentKey, proposal);
  const nextExperimentsReadme = insertExperimentIndex(experimentsReadme, experimentKey, proposal);

  try {
    await mkdir(join(directory, "src"), { recursive: true });
    await Promise.all([
      atomicWriteText(join(directory, "platformio.ini"), substitute(proposal.files.platformioIni)),
      atomicWriteText(join(directory, "wokwi.toml"), substitute(proposal.files.wokwiToml)),
      atomicWriteText(join(directory, "diagram.json"), substitute(proposal.files.diagramJson)),
      atomicWriteText(join(directory, "src", "main.cpp"), substitute(proposal.files.mainCpp)),
      atomicWriteText(join(directory, "README.md"), substitute(proposal.files.readme)),
    ]);
    await atomicWriteText(join(root, "README.md"), nextRootReadme);
    await atomicWriteText(join(root, "experiments", "README.md"), nextExperimentsReadme);
    await atomicWriteText(join(root, "learning", "roadmap.json"), `${JSON.stringify(roadmap, null, 2)}\n`);
    return { experimentKey, directory, roadmap };
  } catch (error) {
    await Promise.all([
      atomicWriteText(join(root, "README.md"), rootReadme),
      atomicWriteText(join(root, "experiments", "README.md"), experimentsReadme),
      atomicWriteText(join(root, "learning", "roadmap.json"), roadmapText),
    ]);
    await rm(directory, { recursive: true, force: true });
    throw error;
  }
}
