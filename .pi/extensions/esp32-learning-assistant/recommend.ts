import type { ActiveSession, ExperimentInfo, LearnerProfile, LearningProgress, RoadmapViewNode } from "./types.ts";

export interface RoadmapRecommendation {
  kind: "continue" | "learn" | "prerequisite" | "create" | "verify" | "review" | "complete";
  nodeId?: string;
  experimentKey?: string;
  text: string;
}

const phaseOrder = ["foundations", "io-and-timing", "interrupts", "concurrency", "reliability-and-power", "applications"];

export function recommendRoadmapNext(
  nodes: RoadmapViewNode[],
  profile: LearnerProfile,
  active: ActiveSession | null,
): RoadmapRecommendation {
  if (active) {
    const node = nodes.find((item) => item.experimentKey === active.experimentKey);
    return { kind: "continue", nodeId: node?.id, experimentKey: active.experimentKey, text: `继续学习 ${node?.title ?? active.experimentKey}` };
  }
  const score = (node: RoadmapViewNode) => node.tags.filter((tag) => profile.focusTags.includes(tag)).length;
  const ordered = (states: RoadmapViewNode["state"][]) => nodes
    .map((node, index) => ({ node, index }))
    .filter(({ node }) => states.includes(node.state))
    .sort((a, b) => score(b.node) - score(a.node)
      || phaseOrder.indexOf(a.node.phase) - phaseOrder.indexOf(b.node.phase)
      || a.index - b.index
      || a.node.id.localeCompare(b.node.id));
  const available = ordered(["available"])[0]?.node;
  const planned = ordered(["planned"])[0]?.node;
  if (planned && (!available || score(planned) > score(available))) {
    return { kind: "create", nodeId: planned.id, text: `创建学习章节：${planned.title}` };
  }
  if (available) return { kind: "learn", nodeId: available.id, experimentKey: available.experimentKey ?? undefined, text: `下一章节：${available.title}` };
  if (planned) return { kind: "create", nodeId: planned.id, text: `创建学习章节：${planned.title}` };
  const lockedTarget = nodes.map((node, index) => ({ node, index })).filter(({ node }) => node.state === "locked" && score(node) > 0).sort((a, b) => score(b.node) - score(a.node) || a.index - b.index)[0]?.node;
  if (lockedTarget) return { kind: "prerequisite", nodeId: lockedTarget.unmetPrerequisites[0], text: `先完成 ${lockedTarget.title} 的前置知识：${lockedTarget.unmetPrerequisites.join(", ")}` };
  return { kind: "complete", text: "当前学习路线已完成" };
}

export interface Recommendation {
  kind: "continue" | "new" | "verify" | "review" | "complete";
  experimentKey?: string;
  text: string;
}

export function recommendNext(
  experiments: ExperimentInfo[],
  progress: LearningProgress,
  active: ActiveSession | null,
): Recommendation {
  const ordered = [...experiments].filter((item) => item.missingFiles.length === 0).sort((a, b) => a.id - b.id);
  if (active) {
    const experiment = ordered.find((item) => item.key === active.experimentKey);
    const gap = active.quiz?.gaps[0];
    return {
      kind: "continue",
      experimentKey: active.experimentKey,
      text: gap ? `继续理解：${gap}` : `继续理解 ${experiment?.title ?? active.experimentKey} 的核心概念`,
    };
  }

  const unassessed = ordered.find((item) => progress.experiments[item.key]?.status === "unassessed");
  if (unassessed) {
    return { kind: "new", experimentKey: unassessed.key, text: `开始学习 ${unassessed.key} ${unassessed.title}` };
  }

  const unverified = ordered.find((item) => {
    const itemProgress = progress.experiments[item.key];
    return itemProgress && (itemProgress.build !== "passed" || itemProgress.simulation !== "passed");
  });
  if (unverified) {
    return { kind: "verify", experimentKey: unverified.key, text: `补充验证 ${unverified.key} ${unverified.title}` };
  }

  const weak = ordered.find((item) => {
    const mastery = progress.experiments[item.key]?.mastery;
    return mastery !== null && mastery !== undefined && mastery < 3;
  });
  if (weak) {
    return { kind: "review", experimentKey: weak.key, text: `可选回顾 ${weak.key} ${weak.title}` };
  }

  return { kind: "complete", text: "所有已登记实验均已完成验证" };
}
