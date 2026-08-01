import { join, resolve } from "node:path";
import {
  withFileMutationQueue,
  type ExtensionAPI,
  type ExtensionContext,
} from "@earendil-works/pi-coding-agent";
import { runPlatformioBuild } from "./build.ts";
import { loadChapterDraft, saveChapterDraft } from "./chapter-draft.ts";
import { registerLearningCommands, type LearningRuntime } from "./commands.ts";
import { renderWidgetLines } from "./dashboard.ts";
import { discoverExperiments, loadExperimentContext } from "./experiments.ts";
import { captureGitSnapshot, diffGitSnapshot } from "./git.ts";
import { loadPersonalizedRoadmap, loadProfile } from "./profile.ts";
import { deriveRoadmap, loadBaseRoadmap, mergeRoadmap } from "./roadmap.ts";
import { registerRoadmapCommands } from "./roadmap-commands.ts";
import { recommendRoadmapNext } from "./recommend.ts";
import { registerRoadmapTools } from "./roadmap-tools.ts";
import { renderRoadmapWidgetLines } from "./roadmap-ui.ts";
import { deleteDraft, loadDraft, loadProgress, saveDraft } from "./state.ts";
import { registerLearningTools } from "./tools.ts";

export default function esp32LearningAssistant(pi: ExtensionAPI): void {
  let currentContext: ExtensionContext | null = null;
  const runtime: LearningRuntime = {
    root: "",
    experiments: [],
    progress: { schemaVersion: 1, updatedAt: new Date(0).toISOString(), experiments: {}, recentSessions: [] },
    active: null,
    profile: { schemaVersion: 1, goal: "", focusTags: ["foundations"], updatedAt: new Date(0).toISOString() },
    roadmap: { schemaVersion: 1, baseVersion: 1, goal: "", nodes: [] },
    roadmapView: [],
    chapterDraft: null,
    chapterBase: null,
    refreshRoadmap() {
      runtime.roadmapView = deriveRoadmap(runtime.roadmap, runtime.experiments, runtime.progress, runtime.active);
    },
    refreshWidget(ctx) {
      ctx.ui.setWidget("esp32-learning", runtime.active ? renderWidgetLines(runtime) : renderRoadmapWidgetLines(runtime));
    },
    async persistDraft(session) {
      runtime.active = session;
      const path = join(runtime.root, ".pi", "learning-assistant", "active-session.json");
      await withFileMutationQueue(path, () => saveDraft(runtime.root, session));
    },
    async clearDraft() {
      await deleteDraft(runtime.root);
    },
    async runBuild(experiment, signal) {
      return runPlatformioBuild({
        experiment,
        runtimeRoot: join(runtime.root, ".pi", "learning-assistant"),
        signal,
        exec: async (command, args, options) => {
          const result = await pi.exec(command, args, options);
          return { stdout: result.stdout, stderr: result.stderr, code: result.code };
        },
      });
    },
    async captureGit(experiment) {
      try {
        return await captureGitSnapshot(runtime.root, experiment, async (args, cwd) => {
          const result = await pi.exec("git", args, { cwd, timeout: 10000 });
          if (result.code !== 0) throw new Error(result.stderr || "git command failed");
          return result.stdout;
        });
      } catch {
        return null;
      }
    },
    async diffGit(experiment, snapshot) {
      const result = await diffGitSnapshot(runtime.root, experiment, snapshot, async (args, cwd) => {
        const command = await pi.exec("git", args, { cwd, timeout: 10000 });
        if (command.code !== 0) throw new Error(command.stderr || "git command failed");
        return command.stdout;
      });
      return result.changedDuringSession;
    },
    async changedPaths() {
      const result = await pi.exec("git", ["status", "--porcelain=v1", "--untracked-files=all"], {
        cwd: runtime.root,
        timeout: 10000,
      });
      if (result.code !== 0) return [];
      return result.stdout.split(/\r?\n/).filter(Boolean).map((line) => line.slice(3).replaceAll("\\", "/"));
    },
  };

  registerLearningCommands(pi, runtime);
  registerRoadmapCommands(pi, runtime);
  registerLearningTools(pi, {
    getSession: () => runtime.active,
    getExperiment: () => runtime.experiments.find((item) => item.key === runtime.active?.experimentKey) ?? null,
    saveSession: (session) => runtime.persistDraft(session),
    loadContext: loadExperimentContext,
    onSessionUpdated: () => {
      if (currentContext) runtime.refreshWidget(currentContext);
    },
  });
  registerRoadmapTools(pi, {
    getProfile: () => runtime.profile,
    getRoadmap: () => runtime.roadmap,
    getView: () => runtime.roadmapView,
    getRecommendation: () => recommendRoadmapNext(runtime.roadmapView, runtime.profile, runtime.active),
    getExperiments: () => runtime.experiments,
    getDraft: () => runtime.chapterDraft,
    saveDraft: async (proposal) => {
      const path = join(runtime.root, ".pi", "learning-assistant", "chapter-draft.json");
      await withFileMutationQueue(path, () => saveChapterDraft(runtime.root, proposal));
      runtime.chapterDraft = proposal;
    },
    onUpdated: () => { if (currentContext) runtime.refreshWidget(currentContext); },
  });

  pi.on("session_start", async (_event, ctx) => {
    currentContext = ctx;
    if (!ctx.isProjectTrusted()) {
      ctx.ui.notify("ESP32 学习助手需要受信任的项目", "warning");
      return;
    }
    const rootResult = await pi.exec("git", ["rev-parse", "--show-toplevel"], { cwd: ctx.cwd, timeout: 10000 });
    runtime.root = rootResult.code === 0 ? resolve(rootResult.stdout.trim()) : resolve(ctx.cwd);
    try {
      runtime.experiments = await discoverExperiments(runtime.root);
      runtime.progress = await loadProgress(runtime.root, runtime.experiments);
      runtime.active = await loadDraft(runtime.root);
      runtime.profile = await loadProfile(runtime.root);
      const baseRoadmap = await loadBaseRoadmap(runtime.root);
      runtime.roadmap = mergeRoadmap(await loadPersonalizedRoadmap(runtime.root, baseRoadmap), baseRoadmap);
      runtime.chapterDraft = await loadChapterDraft(runtime.root);
      runtime.refreshRoadmap();
    } catch (error) {
      ctx.ui.notify(`学习助手初始化失败：${(error as Error).message}`, "error");
      return;
    }

    if (runtime.active && ctx.mode === "tui") {
      const experiment = runtime.experiments.find((item) => item.key === runtime.active?.experimentKey);
      const choice = await ctx.ui.select(
        "发现未完成的学习草稿",
        [`恢复 ${experiment?.key ?? runtime.active.experimentKey}`, "丢弃草稿"],
      );
      if (choice === "丢弃草稿") {
        await runtime.clearDraft();
        runtime.active = null;
      }
    }
    runtime.refreshWidget(ctx);
    ctx.ui.setStatus("esp32-learning", `ESP32: ${runtime.experiments.length} experiments`);
  });

  pi.on("session_tree", async (_event, ctx) => {
    currentContext = ctx;
    if (!runtime.root) return;
    runtime.active = await loadDraft(runtime.root);
    runtime.chapterDraft = await loadChapterDraft(runtime.root);
    runtime.refreshRoadmap();
    runtime.refreshWidget(ctx);
  });

  pi.on("session_shutdown", async (_event, ctx) => {
    if (runtime.root && runtime.active) await runtime.persistDraft(runtime.active);
    ctx.ui.setWidget("esp32-learning", undefined);
    ctx.ui.setStatus("esp32-learning", undefined);
    currentContext = null;
  });
}
