import type { LearningRuntime } from "./commands.ts";
import { recommendRoadmapNext } from "./recommend.ts";

export function renderRoadmapWidgetLines(runtime: LearningRuntime): string[] {
  const complete = runtime.roadmapView.filter((node) => node.state === "completed").length;
  const available = runtime.roadmapView.filter((node) => node.state === "available").length;
  const planned = runtime.roadmapView.filter((node) => node.state === "planned").length;
  const recommendation = recommendRoadmapNext(runtime.roadmapView, runtime.profile, runtime.active);
  return [
    `ESP32 路线 | ${complete}/${runtime.roadmapView.length} | 可学习 ${available} | 待创建 ${planned}`,
    `目标：${runtime.profile.goal || "完整基础路线"}`,
    `下一步：${recommendation.text}${runtime.chapterDraft ? " | 提案待应用" : ""}`,
  ];
}
