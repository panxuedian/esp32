import type { ActiveSession, ExperimentInfo, LearningProgress } from "./types.ts";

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
