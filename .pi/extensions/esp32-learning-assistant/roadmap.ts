import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { ActiveSession, ExperimentInfo, LearningProgress, LearningRoadmap, RoadmapNode, RoadmapViewNode } from "./types.ts";

export function validateRoadmap(roadmap: LearningRoadmap): string[] {
  const errors: string[] = [];
  if (roadmap.schemaVersion !== 1) errors.push("unsupported roadmap schema");
  const ids = new Set<string>();
  for (const node of roadmap.nodes) {
    if (ids.has(node.id)) errors.push(`duplicate node: ${node.id}`);
    ids.add(node.id);
  }
  for (const node of roadmap.nodes) {
    for (const prerequisite of node.prerequisites) {
      if (!ids.has(prerequisite)) errors.push(`missing prerequisite ${prerequisite} for ${node.id}`);
    }
  }
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const byId = new Map(roadmap.nodes.map((node) => [node.id, node]));
  function visit(id: string): void {
    if (visiting.has(id)) { errors.push(`cycle detected at ${id}`); return; }
    if (visited.has(id)) return;
    visiting.add(id);
    for (const prerequisite of byId.get(id)?.prerequisites ?? []) visit(prerequisite);
    visiting.delete(id);
    visited.add(id);
  }
  for (const node of roadmap.nodes) visit(node.id);
  return [...new Set(errors)];
}

export function mergeRoadmap(personalized: LearningRoadmap, base: LearningRoadmap): LearningRoadmap {
  const ai = personalized.nodes.filter((node) => node.source === "ai");
  const coreIds = new Set(base.nodes.map((node) => node.id));
  return {
    schemaVersion: 1,
    baseVersion: base.baseVersion,
    goal: personalized.goal,
    nodes: [...base.nodes, ...ai.filter((node) => !coreIds.has(node.id))],
  };
}

function prerequisiteCompleted(node: RoadmapNode, byId: Map<string, RoadmapNode>, progress: LearningProgress): boolean {
  if (!node.experimentKey) return false;
  const item = progress.experiments[node.experimentKey];
  return item?.status === "completed" && (item.mastery ?? 0) >= 2;
}

export function deriveRoadmap(
  roadmap: LearningRoadmap,
  experiments: ExperimentInfo[],
  progress: LearningProgress,
  active: ActiveSession | null,
): RoadmapViewNode[] {
  const byId = new Map(roadmap.nodes.map((node) => [node.id, node]));
  const validExperiments = new Set(experiments.filter((item) => item.missingFiles.length === 0).map((item) => item.key));
  return roadmap.nodes.map((node) => {
    const unmetPrerequisites = node.prerequisites.filter((id) => {
      const prerequisite = byId.get(id);
      return !prerequisite || !prerequisiteCompleted(prerequisite, byId, progress);
    });
    const item = node.experimentKey ? progress.experiments[node.experimentKey] : undefined;
    let state: RoadmapViewNode["state"];
    if (active && node.experimentKey === active.experimentKey) state = "learning";
    else if (item?.status === "completed") state = "completed";
    else if (unmetPrerequisites.length) state = "locked";
    else if (!node.experimentKey || !validExperiments.has(node.experimentKey)) state = "planned";
    else state = "available";
    return { ...node, state, unmetPrerequisites };
  });
}

export async function loadBaseRoadmap(root: string): Promise<LearningRoadmap> {
  const roadmap = JSON.parse(await readFile(join(root, ".pi", "learning", "base-roadmap.json"), "utf8")) as LearningRoadmap;
  const errors = validateRoadmap(roadmap);
  if (errors.length) throw new Error(`Invalid base roadmap: ${errors.join("; ")}`);
  return roadmap;
}
