import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type {
  ExtensionAPI,
  ExtensionCommandContext,
  ExtensionContext,
} from "@earendil-works/pi-coding-agent";
import { showLearningDashboard } from "./dashboard.ts";
import {
  experimentFromChangedPaths,
  experimentFromCwd,
  resolveExperiment,
} from "./experiments.ts";
import {
  completeProgress,
  renderDailyEntry,
  writeCompletedRecords,
  type CompletedSessionView,
} from "./markdown.ts";
import { recommendNext } from "./recommend.ts";
import type {
  ActiveSession,
  BuildResult,
  ExperimentInfo,
  GitSnapshot,
  LearningProgress,
  NoteKind,
} from "./types.ts";

export interface LearningRuntime {
  root: string;
  experiments: ExperimentInfo[];
  progress: LearningProgress;
  active: ActiveSession | null;
  refreshWidget(ctx: ExtensionContext): void;
  persistDraft(session: ActiveSession): Promise<void>;
  clearDraft(): Promise<void>;
  runBuild(experiment: ExperimentInfo, signal?: AbortSignal): Promise<BuildResult>;
  captureGit(experiment: ExperimentInfo): Promise<GitSnapshot | null>;
  diffGit(experiment: ExperimentInfo, snapshot: GitSnapshot): Promise<string[]>;
  changedPaths(): Promise<string[]>;
}

const phaseLabel = {
  introduction: "知识导览",
  exploration: "代码探索",
  build: "构建",
  quiz: "即时测验",
  finishing: "总结",
} as const;
const buildLabel = { passed: "通过", failed: "失败", unavailable: "不可用" } as const;
const simulationLabel = { not_checked: "未验证", passed: "通过", failed: "失败" } as const;

function experimentFor(runtime: LearningRuntime, key: string): ExperimentInfo | undefined {
  return runtime.experiments.find((item) => item.key === key);
}

export function formatLearningStatus(runtime: LearningRuntime, now = new Date()): string {
  const recommendation = recommendNext(runtime.experiments, runtime.progress, runtime.active);
  if (!runtime.active) {
    const assessed = Object.values(runtime.progress.experiments).filter((item) => item.status !== "unassessed").length;
    return [
      "ESP32 学习助手：当前没有进行中的学习",
      `已评估：${assessed}/${runtime.experiments.length}`,
      `建议：${recommendation.text}`,
    ].join("\n");
  }
  const experiment = experimentFor(runtime, runtime.active.experimentKey);
  const elapsedMinutes = Math.max(0, Math.round((now.getTime() - Date.parse(runtime.active.startedAt)) / 60000));
  return [
    `当前实验：${runtime.active.experimentKey} ${experiment?.title ?? ""}`.trim(),
    `阶段：${phaseLabel[runtime.active.phase]} | 用时：${elapsedMinutes} 分钟`,
    `构建：${runtime.active.build ? buildLabel[runtime.active.build.status] : "未运行"} | 仿真：${simulationLabel[runtime.active.simulation]}`,
    `笔记：${runtime.active.notes.length} | 掌握度：${runtime.active.mastery === null ? "未评估" : `${runtime.active.mastery}/5`}`,
    `建议：${recommendation.text}`,
  ].join("\n");
}

function notify(ctx: ExtensionCommandContext, message: string, level: "info" | "warning" | "error" = "info"): void {
  if (ctx.hasUI) ctx.ui.notify(message, level);
  else console.log(message);
}

async function chooseExperiment(
  args: string,
  ctx: ExtensionCommandContext,
  runtime: LearningRuntime,
): Promise<ExperimentInfo | undefined> {
  const explicit = resolveExperiment(runtime.experiments, args);
  if (args.trim() && !explicit) {
    notify(ctx, `找不到实验：${args.trim()}`, "error");
    return undefined;
  }
  let inferred = explicit;
  if (!inferred) inferred = experimentFromCwd(runtime.experiments, ctx.cwd);
  if (!inferred) inferred = experimentFromChangedPaths(runtime.experiments, await runtime.changedPaths());
  if (!inferred && ctx.hasUI) {
    const options = runtime.experiments.map((item) => `${item.key} ${item.title}`);
    const selected = await ctx.ui.select("选择要学习的实验", options);
    if (selected) inferred = runtime.experiments.find((item) => selected.startsWith(`${item.key} `));
  }
  if (!inferred) {
    notify(ctx, "无法推断实验，请使用 /learn-start [编号]", "warning");
    return undefined;
  }
  if (!explicit && ctx.hasUI) {
    const confirmed = await ctx.ui.confirm("确认实验", `${inferred.key} ${inferred.title}`);
    if (!confirmed) return undefined;
  }
  return inferred;
}

function parseNote(args: string): { kind: NoteKind; text: string } {
  const match = args.match(/^(insight|question|pitfall|observation)\s*:\s*(.*)$/is);
  return match
    ? { kind: match[1] as NoteKind, text: match[2].trim() }
    : { kind: "observation", text: args.trim() };
}

export function registerLearningCommands(pi: ExtensionAPI, runtime: LearningRuntime): void {
  pi.registerCommand("learn-start", {
    description: "开始或恢复一个 ESP32 实验学习会话",
    handler: async (args, ctx) => {
      if (!runtime.root) return notify(ctx, "学习助手尚未初始化", "error");
      if (runtime.active) {
        if (!ctx.hasUI) return notify(ctx, "已有学习草稿，请先执行 /learn-finish", "warning");
        const choice = await ctx.ui.select("已有学习草稿", ["继续当前学习", "保留草稿并取消", "丢弃草稿"]);
        if (choice === "继续当前学习") {
          runtime.refreshWidget(ctx);
          return notify(ctx, formatLearningStatus(runtime));
        }
        if (choice !== "丢弃草稿") return;
        await runtime.clearDraft();
        runtime.active = null;
      }

      const experiment = await chooseExperiment(args, ctx, runtime);
      if (!experiment) return;
      if (experiment.missingFiles.length) {
        return notify(ctx, `实验不完整：${experiment.missingFiles.join(", ")}`, "error");
      }
      const startedAt = new Date().toISOString();
      const session: ActiveSession = {
        schemaVersion: 1,
        experimentKey: experiment.key,
        startedAt,
        phase: "introduction",
        notes: [],
        build: null,
        simulation: "not_checked",
        mastery: null,
        reflection: "",
        quiz: null,
        completion: null,
        gitStart: await runtime.captureGit(experiment),
      };
      runtime.active = session;
      await runtime.persistDraft(session);
      runtime.progress.experiments[experiment.key].status = "learning";
      pi.setSessionName(`学习 ${experiment.key.slice(0, 2)}：${experiment.title}`);
      runtime.refreshWidget(ctx);
      pi.sendUserMessage(
        `请使用 esp32-learning-guide 技能开始学习 ${experiment.key} ${experiment.title}。先调用 learning_context，用简短的实践导览帮助我快速理解新知识。`,
      );
    },
  });

  pi.registerCommand("learn-status", {
    description: "显示当前学习状态和下一步建议",
    handler: async (_args, ctx) => notify(ctx, formatLearningStatus(runtime)),
  });

  pi.registerCommand("learn-note", {
    description: "添加学习笔记，可使用 kind:text 分类",
    handler: async (args, ctx) => {
      if (!runtime.active) return notify(ctx, "请先使用 /learn-start 开始学习", "warning");
      let text = args.trim();
      if (!text && ctx.mode === "tui") text = (await ctx.ui.editor("记录学习笔记", ""))?.trim() ?? "";
      if (!text) return notify(ctx, "笔记内容不能为空", "warning");
      const note = parseNote(text);
      runtime.active = {
        ...runtime.active,
        phase: runtime.active.phase === "introduction" ? "exploration" : runtime.active.phase,
        notes: [...runtime.active.notes, { ...note, createdAt: new Date().toISOString() }],
      };
      await runtime.persistDraft(runtime.active);
      runtime.refreshWidget(ctx);
      notify(ctx, "学习笔记已保存");
    },
  });

  pi.registerCommand("learn-build", {
    description: "在当前实验目录运行 pio run 并记录结果",
    handler: async (_args, ctx) => {
      if (!runtime.active) return notify(ctx, "请先使用 /learn-start 开始学习", "warning");
      const experiment = experimentFor(runtime, runtime.active.experimentKey);
      if (!experiment) return notify(ctx, "当前实验已不存在", "error");
      runtime.active = { ...runtime.active, phase: "build" };
      await runtime.persistDraft(runtime.active);
      notify(ctx, `正在构建 ${experiment.key}...`);
      try {
        const result = await runtime.runBuild(experiment, ctx.signal);
        runtime.active = { ...runtime.active, build: result };
        await runtime.persistDraft(runtime.active);
        runtime.refreshWidget(ctx);
        notify(ctx, `构建${buildLabel[result.status]}\n${result.summary}`, result.status === "passed" ? "info" : "warning");
      } catch (error) {
        notify(ctx, `构建执行失败：${(error as Error).message}`, "error");
      }
    },
  });

  pi.registerCommand("learn-quiz", {
    description: "开始当前实验的轻量即时测验",
    handler: async (_args, ctx) => {
      if (!runtime.active) return notify(ctx, "请先使用 /learn-start 开始学习", "warning");
      runtime.active = { ...runtime.active, phase: "quiz" };
      await runtime.persistDraft(runtime.active);
      runtime.refreshWidget(ctx);
      pi.sendUserMessage(
        "请使用 esp32-learning-guide 技能对当前实验进行即时测验。先调用 learning_context，一次只问一题，共 3～5 题；结束后调用 learning_record 记录 quiz 结果。",
      );
    },
  });

  pi.registerCommand("learn-finish", {
    description: "预览、确认并保存当前学习记录",
    handler: async (args, ctx) => {
      if (!runtime.active) return notify(ctx, "当前没有进行中的学习", "warning");
      const experiment = experimentFor(runtime, runtime.active.experimentKey);
      if (!experiment) return notify(ctx, "当前实验已不存在", "error");

      let simulation = runtime.active.simulation;
      let mastery = runtime.active.mastery;
      let reflection = runtime.active.reflection;
      if (ctx.mode === "tui") {
        const simulationChoice = await ctx.ui.select("Wokwi 仿真结果", ["通过", "失败", "未验证"]);
        if (!simulationChoice) return;
        simulation = simulationChoice === "通过" ? "passed" : simulationChoice === "失败" ? "failed" : "not_checked";
        const masteryChoice = await ctx.ui.select("当前掌握度", [
          "0 - 未开始",
          "1 - 已浏览",
          "2 - 能跟着完成",
          "3 - 能解释原理",
          "4 - 能独立实现",
          "5 - 能迁移应用和排错",
        ]);
        if (!masteryChoice) return;
        mastery = Number(masteryChoice.slice(0, 1));
        reflection = (await ctx.ui.editor("最后补充（可留空）", reflection))?.trim() ?? reflection;
      } else {
        const [simulationArg, masteryArg] = args.trim().split(/\s+/);
        if (!(["passed", "failed", "not_checked"] as string[]).includes(simulationArg) || !/^[0-5]$/.test(masteryArg ?? "")) {
          return notify(ctx, "非交互模式用法：/learn-finish passed|failed|not_checked 0-5", "warning");
        }
        simulation = simulationArg as typeof simulation;
        mastery = Number(masteryArg);
      }

      runtime.active = { ...runtime.active, phase: "finishing", simulation, mastery, reflection };
      await runtime.persistDraft(runtime.active);
      runtime.refreshWidget(ctx);
      if (!runtime.active.completion) {
        pi.sendUserMessage(
          "请使用 esp32-learning-guide 技能总结当前实验。调用 learning_context 后，通过 learning_record 的 completion 动作记录简短总结、知识点、踩坑和一个实践下一步。完成后提醒我再次执行 /learn-finish。",
        );
        return;
      }

      let gitChanges: string[] = [];
      if (runtime.active.gitStart) {
        try {
          gitChanges = await runtime.diffGit(experiment, runtime.active.gitStart);
        } catch (error) {
          notify(ctx, `无法读取 Git 差异：${(error as Error).message}`, "warning");
        }
      }
      const finishedAt = new Date().toISOString();
      const view: CompletedSessionView = {
        experiment,
        session: runtime.active,
        finishedAt,
        durationMs: Math.max(0, Date.parse(finishedAt) - Date.parse(runtime.active.startedAt)),
        gitChanges,
      };
      const preview = renderDailyEntry(view);
      if (ctx.mode === "tui") await ctx.ui.editor("学习记录预览", preview);
      else console.log(preview);
      const confirmed = ctx.hasUI ? await ctx.ui.confirm("确认写入学习记录？", `${experiment.key} ${experiment.title}`) : true;
      if (!confirmed) return notify(ctx, "已保留学习草稿，未写入正式记录", "warning");

      try {
        const updatedProgress = completeProgress(runtime.progress, experiment, runtime.active, finishedAt);
        await writeCompletedRecords(runtime.root, view, updatedProgress, runtime.experiments);
        runtime.progress = updatedProgress;
        await runtime.clearDraft();
        runtime.active = null;
        runtime.refreshWidget(ctx);
        notify(ctx, "学习记录已保存");
      } catch (error) {
        notify(ctx, `保存失败，草稿已保留：${(error as Error).message}`, "error");
      }
    },
  });

  pi.registerCommand("learn-dashboard", {
    description: "打开 ESP32 学习进度总览",
    handler: async (_args, ctx) => showLearningDashboard(ctx, runtime),
  });

  pi.registerCommand("learn-review", {
    description: "快速回顾一个已完成实验",
    handler: async (args, ctx) => {
      const experiment = await chooseExperiment(args, ctx, runtime);
      if (!experiment) return;
      const path = join(runtime.root, "learning", "reviews", `${experiment.key}.md`);
      try {
        await readFile(path, "utf8");
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") {
          return notify(ctx, "该实验还没有学习总结，请先完成一次学习", "warning");
        }
        return notify(ctx, `无法读取总结：${(error as Error).message}`, "error");
      }
      pi.sendUserMessage(
        `请使用 esp32-learning-guide 技能，根据 ${path} 为我快速回顾 ${experiment.key} ${experiment.title}，然后问 1～2 个检查问题。不要安排强制复习计划。`,
      );
    },
  });
}
