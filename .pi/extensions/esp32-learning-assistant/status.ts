import type { LearningRuntime } from "./commands.ts";
import { recommendNext, recommendRoadmapNext } from "./recommend.ts";

const phaseLabel = {
  introduction: "知识导览",
  exploration: "代码探索",
  build: "构建",
  quiz: "即时测验",
  finishing: "总结",
} as const;
const buildLabel = { passed: "通过", failed: "失败", unavailable: "不可用" } as const;
const simulationLabel = { not_checked: "未验证", passed: "通过", failed: "失败" } as const;

export function formatLearningStatus(runtime: LearningRuntime, now = new Date()): string {
  const recommendation = recommendNext(runtime.experiments, runtime.progress, runtime.active);
  if (!runtime.active) {
    const assessed = Object.values(runtime.progress.experiments).filter((item) => item.status !== "unassessed").length;
    const route = runtime.roadmapView?.length ? recommendRoadmapNext(runtime.roadmapView, runtime.profile, null) : null;
    return [
      "ESP32 学习助手：当前没有进行中的学习",
      `已评估：${assessed}/${runtime.experiments.length}`,
      `建议：${route?.text ?? recommendation.text}`,
    ].join("\n");
  }
  const experiment = runtime.experiments.find((item) => item.key === runtime.active?.experimentKey);
  const elapsedMinutes = Math.max(0, Math.round((now.getTime() - Date.parse(runtime.active.startedAt)) / 60000));
  return [
    `当前实验：${runtime.active.experimentKey} ${experiment?.title ?? ""}`.trim(),
    `阶段：${phaseLabel[runtime.active.phase]} | 用时：${elapsedMinutes} 分钟`,
    `构建：${runtime.active.build ? buildLabel[runtime.active.build.status] : "未运行"} | 仿真：${simulationLabel[runtime.active.simulation]}`,
    `笔记：${runtime.active.notes.length} | 掌握度：${runtime.active.mastery === null ? "未评估" : `${runtime.active.mastery}/5`}`,
    `建议：${recommendation.text}`,
  ].join("\n");
}
