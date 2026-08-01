import type { LearningRuntime } from "./commands.ts";
import { recommendNext, recommendRoadmapNext, type Recommendation } from "./recommend.ts";
import type { LearningSessionSummary } from "./types.ts";

export interface DashboardRow {
  key: string;
  title: string;
  status: string;
  mastery: string;
  build: string;
  simulation: string;
  current: boolean;
}

export interface DashboardModel {
  total: number;
  assessed: number;
  completed: number;
  rows: DashboardRow[];
  recentSessions: LearningSessionSummary[];
  recommendation: Recommendation;
  goal: string;
  routeTotal: number;
  routeCompleted: number;
  routeAvailable: number;
  routePlanned: number;
  routeRecommendation: string;
  pendingProposal: boolean;
}

const statusLabel = { unassessed: "未评估", learning: "学习中", completed: "已完成" } as const;
const buildLabel = { unknown: "未知", passed: "通过", failed: "失败", unavailable: "不可用" } as const;
const simulationLabel = { not_checked: "未验证", passed: "通过", failed: "失败" } as const;
const phaseLabel = { introduction: "知识导览", exploration: "代码探索", build: "构建", quiz: "即时测验", finishing: "总结" } as const;

export function createDashboardModel(runtime: LearningRuntime): DashboardModel {
  const rows = [...runtime.experiments].sort((a, b) => a.id - b.id).map((experiment) => {
    const progress = runtime.progress.experiments[experiment.key];
    return {
      key: experiment.key,
      title: experiment.title,
      status: progress ? statusLabel[progress.status] : "未登记",
      mastery: progress?.mastery === null || progress?.mastery === undefined ? "-" : `${progress.mastery}/5`,
      build: progress ? buildLabel[progress.build] : "未知",
      simulation: progress ? simulationLabel[progress.simulation] : "未验证",
      current: runtime.active?.experimentKey === experiment.key,
    };
  });
  return {
    total: rows.length,
    assessed: rows.filter((row) => row.status !== "未评估" && row.status !== "未登记").length,
    completed: rows.filter((row) => row.status === "已完成").length,
    rows,
    recentSessions: [...runtime.progress.recentSessions].sort((a, b) => b.finishedAt.localeCompare(a.finishedAt)).slice(0, 10),
    recommendation: recommendNext(runtime.experiments, runtime.progress, runtime.active),
    goal: runtime.profile?.goal ?? "",
    routeTotal: runtime.roadmapView?.length ?? 0,
    routeCompleted: runtime.roadmapView?.filter((node) => node.state === "completed").length ?? 0,
    routeAvailable: runtime.roadmapView?.filter((node) => node.state === "available").length ?? 0,
    routePlanned: runtime.roadmapView?.filter((node) => node.state === "planned").length ?? 0,
    routeRecommendation: runtime.roadmapView ? recommendRoadmapNext(runtime.roadmapView, runtime.profile, runtime.active).text : "",
    pendingProposal: Boolean(runtime.chapterDraft),
  };
}

function bounded(value: string, width: number): string {
  if (value.length <= width) return value;
  return width <= 1 ? value.slice(0, width) : `${value.slice(0, width - 1)}…`;
}

export function renderDashboardText(model: DashboardModel, width = 100): string {
  const lines = [
    "ESP32 学习总览",
    `已评估 ${model.assessed}/${model.total} | 已完成 ${model.completed}/${model.total}`,
    `路线：${model.routeCompleted}/${model.routeTotal} | 可学习 ${model.routeAvailable} | 待创建 ${model.routePlanned}`,
    `目标：${model.goal || "完整基础路线"}`,
    `路线建议：${model.routeRecommendation}${model.pendingProposal ? " | 已有待应用提案" : ""}`,
    "",
    "实验                         状态    掌握  构建    仿真",
    ...model.rows.map((row) => `${row.current ? ">" : " "} ${row.key} ${row.title} | ${row.status} | ${row.mastery} | ${row.build} | ${row.simulation}`),
    "",
    `推荐：${model.recommendation.text}`,
    "",
    "最近学习：",
    ...(model.recentSessions.length
      ? model.recentSessions.map((item) => `- ${item.finishedAt.slice(0, 10)} ${item.experimentKey} ${item.title} (${item.mastery}/5)`)
      : ["- 暂无"]),
  ];
  return lines.map((line) => bounded(line, Math.max(1, width))).join("\n");
}

export function renderWidgetLines(runtime: LearningRuntime, now = new Date()): string[] {
  if (!runtime.active) return [];
  const experiment = runtime.experiments.find((item) => item.key === runtime.active?.experimentKey);
  const minutes = Math.max(0, Math.round((now.getTime() - Date.parse(runtime.active.startedAt)) / 60000));
  const recommendation = recommendNext(runtime.experiments, runtime.progress, runtime.active);
  return [
    `ESP32 学习 | ${runtime.active.experimentKey} ${experiment?.title ?? ""}`.trim(),
    `阶段：${phaseLabel[runtime.active.phase]} | 构建：${runtime.active.build ? buildLabel[runtime.active.build.status] : "未运行"} | 掌握度：${runtime.active.mastery === null ? "-" : `${runtime.active.mastery}/5`}`,
    `本次：${minutes} 分钟 | 笔记：${runtime.active.notes.length} | 建议：${recommendation.text}`,
  ];
}
