import { validateRoadmap } from "./roadmap.ts";
import type { ChapterProposal, LearningRoadmap, RoadmapPhase } from "./types.ts";

const phases = new Set<RoadmapPhase>(["foundations", "io-and-timing", "interrupts", "concurrency", "reliability-and-power", "applications"]);
const requiredReadme = ["学习目标", "电路", "预期", "实践", "常见"];

export function validateChapterProposal(
  proposal: ChapterProposal,
  roadmap: LearningRoadmap,
  experimentKeys: string[],
): string[] {
  const errors: string[] = [];
  if (proposal.schemaVersion !== 1) errors.push("unsupported proposal schema");
  for (const [name, value] of Object.entries({ title: proposal.title, objective: proposal.objective, rationale: proposal.rationale, observableBehavior: proposal.observableBehavior, exercise: proposal.exercise })) {
    if (!value?.trim()) errors.push(`${name} cannot be blank`);
    if ((value?.length ?? 0) > 1000) errors.push(`${name} is too long`);
  }
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(proposal.slug)) errors.push("invalid slug");
  if (!phases.has(proposal.phase)) errors.push("invalid phase");
  if (!proposal.concepts?.length) errors.push("concepts cannot be empty");
  if (!proposal.tags?.length) errors.push("tags cannot be empty");
  const ids = new Set(roadmap.nodes.map((node) => node.id));
  for (const prerequisite of proposal.prerequisites ?? []) if (!ids.has(prerequisite)) errors.push(`missing prerequisite: ${prerequisite}`);
  if (experimentKeys.some((key) => key === proposal.slug || key.endsWith(`-${proposal.slug}`))) errors.push(`duplicate experiment slug: ${proposal.slug}`);
  if (ids.has(proposal.slug)) errors.push(`duplicate roadmap node: ${proposal.slug}`);
  const candidate: LearningRoadmap = { ...roadmap, nodes: [...roadmap.nodes, { id: proposal.slug, title: proposal.title, phase: proposal.phase, prerequisites: proposal.prerequisites, concepts: proposal.concepts, tags: proposal.tags, experimentKey: null, source: "ai" }] };
  errors.push(...validateRoadmap(candidate));

  const files = proposal.files;
  if (!files) return [...errors, "files are required"];
  for (const [name, content] of Object.entries(files)) {
    if (!content.trim()) errors.push(`${name} cannot be blank`);
    if (content.startsWith("\ufeff")) errors.push(`${name} contains BOM`);
    if (/[A-Za-z]:\\|\/(?:Users|home)\//.test(content)) errors.push(`${name} contains absolute path`);
    if (Buffer.byteLength(content, "utf8") > 50 * 1024) errors.push(`${name} exceeds 50KB`);
  }
  let diagram: unknown;
  try { diagram = JSON.parse(files.diagramJson); } catch { errors.push("diagramJson is invalid JSON"); }
  const diagramText = diagram ? JSON.stringify(diagram) : "";
  if (!diagramText.includes("$serialMonitor:RX") || !diagramText.includes("$serialMonitor:TX")) errors.push("diagram must keep serial monitor wiring");
  if (!/Serial\.begin\s*\(/.test(files.mainCpp)) errors.push("mainCpp must call Serial.begin");
  if (!/(?:Serial\.(?:print|printf)|digitalWrite|analogWrite)\s*\(/.test(files.mainCpp)) errors.push("mainCpp needs observable output");
  const environment = files.platformioIni.match(/\[env:([^\]]+)\]/)?.[1];
  if (!environment || !/framework\s*=\s*arduino/.test(files.platformioIni)) errors.push("platformio.ini must define an Arduino environment");
  if (environment && (!files.wokwiToml.includes(`.pio/build/${environment}/firmware.elf`) || !files.wokwiToml.includes(`.pio/build/${environment}/firmware.bin`))) errors.push("wokwi paths must match PlatformIO environment");
  for (const section of requiredReadme) if (!files.readme.includes(section)) errors.push(`README missing section: ${section}`);
  const sourcePins = [...files.mainCpp.matchAll(/(?:#define\s+[A-Z0-9_]+_PIN\s+|[A-Z0-9_]+_PIN\s*=\s*)(\d+)/g)].map((match) => match[1]);
  for (const pin of sourcePins) if (!diagramText.includes(`esp:${pin}`)) errors.push(`source pin ${pin} is missing from diagram`);
  return [...new Set(errors)];
}
