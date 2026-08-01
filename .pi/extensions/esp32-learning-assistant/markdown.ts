import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { atomicWriteText, saveProgress, validateMastery } from "./state.ts";
import type { ActiveSession, ExperimentInfo, LearningProgress } from "./types.ts";

export interface CompletedSessionView {
  experiment: ExperimentInfo;
  session: ActiveSession;
  finishedAt: string;
  durationMs: number;
  gitChanges: string[];
}

const statusLabel = {
  unassessed: "未评估",
  learning: "学习中",
  completed: "已完成",
} as const;
const buildLabel = { unknown: "未知", passed: "通过", failed: "失败", unavailable: "不可用" } as const;
const simulationLabel = { not_checked: "未验证", passed: "通过", failed: "失败" } as const;
const noteLabel = { insight: "理解", question: "问题", pitfall: "踩坑", observation: "观察" } as const;

function bullets(values: string[]): string {
  return values.length ? values.map((value) => `- ${value}`).join("\n") : "- 无";
}

function escapeCell(value: string): string {
  return value.replace(/\r?\n/g, " ").replace(/\|/g, "\\|");
}

function durationLabel(durationMs: number): string {
  const minutes = Math.max(1, Math.round(durationMs / 60000));
  return `${minutes} 分钟`;
}

export function renderDailyEntry(view: CompletedSessionView): string {
  const { experiment, session } = view;
  if (!session.completion) throw new Error("A completion draft is required to render learning records");
  const time = view.finishedAt.slice(11, 16);
  const notes = session.notes.map((note) => `${noteLabel[note.kind]}：${note.text}`);
  const pitfalls = [...new Set([
    ...session.completion.pitfalls,
    ...session.notes.filter((note) => note.kind === "pitfall").map((note) => note.text),
  ])];
  return [
    `## ${time} ${experiment.key} ${experiment.title}`,
    "",
    `- 用时：${durationLabel(view.durationMs)}`,
    `- 构建：${session.build ? buildLabel[session.build.status] : "未运行"}`,
    `- 仿真：${simulationLabel[session.simulation]}`,
    `- 掌握度：${session.mastery ?? 0}/5`,
    "",
    "### 学习目标",
    "",
    session.completion.summary,
    "",
    "### 关键理解",
    "",
    bullets(session.completion.knowledgePoints),
    "",
    "### 验证结果",
    "",
    `- PlatformIO：${session.build ? buildLabel[session.build.status] : "未运行"}`,
    `- Wokwi：${simulationLabel[session.simulation]}`,
    session.quiz ? `- 即时测验：${session.quiz.score}/${session.quiz.total}` : "- 即时测验：未进行",
    "",
    "### 学习笔记",
    "",
    bullets(notes),
    "",
    "### 问题与踩坑",
    "",
    bullets(pitfalls),
    "",
    "### 本次变更",
    "",
    bullets(view.gitChanges),
    "",
    "### 下一步",
    "",
    session.completion.nextStep,
    "",
  ].join("\n");
}

export function appendDailyEntry(existing: string, date: string, entry: string): string {
  const normalized = existing.trimEnd();
  if (!normalized) return `# ${date}\n\n${entry.trim()}\n`;
  const heading = new RegExp(`^# ${date.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "m");
  const prefix = heading.test(normalized) ? normalized : `# ${date}\n\n${normalized}`;
  return `${prefix}\n\n${entry.trim()}\n`;
}

function previousBullets(previous: string): string[] {
  return previous.split(/\r?\n/)
    .filter((line) => line.startsWith("- "))
    .map((line) => line.slice(2).trim())
    .filter((line) => line && line !== "无");
}

export function renderExperimentReview(view: CompletedSessionView, previous: string): string {
  const { experiment, session } = view;
  if (!session.completion) throw new Error("A completion draft is required to render a review");
  const observations = session.notes
    .filter((note) => note.kind === "observation" || note.kind === "insight")
    .map((note) => note.text);
  const pitfalls = [...new Set([
    ...previousBullets(previous),
    ...session.completion.pitfalls,
    ...session.notes.filter((note) => note.kind === "pitfall").map((note) => note.text),
  ])];
  return [
    `# ${experiment.key} ${experiment.title}`,
    "",
    `最近更新：${view.finishedAt}`,
    "",
    "## 核心总结",
    "",
    session.completion.summary,
    "",
    "## 知识点",
    "",
    bullets(session.completion.knowledgePoints),
    "",
    "## 观察记录",
    "",
    bullets(observations),
    "",
    "## 历史踩坑",
    "",
    bullets(pitfalls),
    "",
    "## 下一步",
    "",
    session.completion.nextStep,
    "",
  ].join("\n");
}

export function renderLearningReadme(
  experiments: ExperimentInfo[],
  progress: LearningProgress,
  recent: Array<{ date: string; experimentKey: string; title: string }>,
): string {
  const rows = [...experiments].sort((a, b) => a.id - b.id).map((experiment) => {
    const item = progress.experiments[experiment.key];
    if (!item) return `| ${experiment.key} ${escapeCell(experiment.title)} | 未登记 | - | 未知 | 未验证 | - |`;
    return `| ${experiment.key} ${escapeCell(experiment.title)} | ${statusLabel[item.status]} | ${item.mastery === null ? "-" : `${item.mastery}/5`} | ${buildLabel[item.build]} | ${simulationLabel[item.simulation]} | ${item.lastStudiedAt?.slice(0, 10) ?? "-"} |`;
  });
  const recentLines = recent.length
    ? recent.slice(0, 10).map((item) => `- ${item.date}：${item.experimentKey} ${item.title}`)
    : ["- 暂无学习记录"];
  return [
    "# ESP32 学习进度",
    "",
    `更新时间：${progress.updatedAt}`,
    "",
    "| 实验 | 状态 | 掌握度 | 构建 | 仿真 | 最近学习 |",
    "|---|---|---:|---|---|---|",
    ...rows,
    "",
    "## 最近学习",
    "",
    ...recentLines,
    "",
    "> 使用 `/learn-start [编号]` 开始学习，使用 `/learn-dashboard` 查看交互式总览。",
    "",
  ].join("\n");
}

async function readOptional(path: string): Promise<string> {
  try {
    return await readFile(path, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return "";
    throw error;
  }
}

export function completeProgress(
  progress: LearningProgress,
  experiment: ExperimentInfo,
  session: ActiveSession,
  finishedAt: string,
): LearningProgress {
  if (!session.completion) throw new Error("A completion draft is required");
  if (session.mastery === null) throw new Error("A mastery score is required");
  const mastery = validateMastery(session.mastery);
  const previous = progress.experiments[experiment.key];
  if (!previous) throw new Error(`Experiment is not registered: ${experiment.key}`);
  return {
    ...progress,
    updatedAt: finishedAt,
    experiments: {
      ...progress.experiments,
      [experiment.key]: {
        ...previous,
        status: "completed",
        mastery,
        lastStudiedAt: finishedAt,
        sessionCount: previous.sessionCount + 1,
        build: session.build?.status ?? "unknown",
        simulation: session.simulation,
        knowledgePoints: [...session.completion.knowledgePoints],
      },
    },
    recentSessions: [{
      finishedAt,
      experimentKey: experiment.key,
      title: experiment.title,
      mastery,
    }, ...progress.recentSessions].slice(0, 20),
  };
}

export async function writeCompletedRecords(
  root: string,
  view: CompletedSessionView,
  progress: LearningProgress,
  experiments: ExperimentInfo[],
): Promise<void> {
  const date = view.finishedAt.slice(0, 10);
  const logPath = join(root, "learning", "logs", `${date}.md`);
  const reviewPath = join(root, "learning", "reviews", `${view.experiment.key}.md`);
  const [existingLog, existingReview] = await Promise.all([
    readOptional(logPath),
    readOptional(reviewPath),
  ]);
  const daily = appendDailyEntry(existingLog, date, renderDailyEntry(view));
  const review = renderExperimentReview(view, existingReview);
  const recent = progress.recentSessions.map((item) => ({
    date: item.finishedAt.slice(0, 10),
    experimentKey: item.experimentKey,
    title: item.title,
  }));
  const readme = renderLearningReadme(experiments, progress, recent);

  await atomicWriteText(logPath, daily);
  await atomicWriteText(reviewPath, review);
  await saveProgress(root, progress);
  await atomicWriteText(join(root, "learning", "README.md"), readme);
}
