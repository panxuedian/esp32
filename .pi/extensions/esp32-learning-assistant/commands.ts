import type {
  ExtensionAPI,
  ExtensionCommandContext,
  ExtensionContext,
} from "@earendil-works/pi-coding-agent";
import {
  experimentFromChangedPaths,
  experimentFromCwd,
  resolveExperiment,
} from "./experiments.ts";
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
}
