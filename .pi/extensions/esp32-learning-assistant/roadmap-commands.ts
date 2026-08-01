import { access } from "node:fs/promises";
import { join } from "node:path";
import type { ExtensionAPI, ExtensionCommandContext } from "@earendil-works/pi-coding-agent";
import { deleteChapterDraft } from "./chapter-draft.ts";
import { validateChapterProposal } from "./chapter-validator.ts";
import { applyChapterProposal, captureChapterBase } from "./chapter-writer.ts";
import type { LearningRuntime } from "./commands.ts";
import { discoverExperiments } from "./experiments.ts";
import { createProfile, savePersonalizedRoadmap, saveProfile } from "./profile.ts";
import { recommendRoadmapNext, type RoadmapRecommendation } from "./recommend.ts";
import { loadProgress, saveProgress } from "./state.ts";
import type { ActiveSession, ChapterProposal, LearnerProfile, RoadmapViewNode } from "./types.ts";

const stateLabel = { completed: "已完成", learning: "学习中", available: "可学习", locked: "未解锁", planned: "待创建" } as const;

export function canCreateChapter(active: ActiveSession | null, draft: ChapterProposal | null): string | null {
  if (active) return "请先完成当前学习或丢弃学习草稿";
  if (draft) return "已有章节提案，请先应用或取消";
  return null;
}

export function formatRoadmapRecommendation(recommendation: RoadmapRecommendation): string {
  if (recommendation.kind === "create") return `${recommendation.text}\n执行：/learn-create ${recommendation.nodeId}`;
  if (recommendation.experimentKey) return `${recommendation.text}\n执行：/learn-start ${recommendation.experimentKey}`;
  return recommendation.text;
}

export function formatRoadmapText(profile: LearnerProfile, nodes: RoadmapViewNode[], recommendation: RoadmapRecommendation, pending: boolean): string {
  const complete = nodes.filter((node) => node.state === "completed").length;
  return [
    "ESP32 个性化学习路线",
    `目标：${profile.goal || "完整基础路线"}`,
    `进度：${complete}/${nodes.length} | 可学习：${nodes.filter((n) => n.state === "available").length} | 待创建：${nodes.filter((n) => n.state === "planned").length}`,
    "",
    ...nodes.map((node) => `${stateLabel[node.state].padEnd(4)} ${node.id} - ${node.title}${node.unmetPrerequisites.length ? ` [缺少: ${node.unmetPrerequisites.join(", ")}]` : ""}`),
    "",
    `建议：${formatRoadmapRecommendation(recommendation)}`,
    pending ? "待处理：已有章节提案，可执行 /learn-create-apply" : "",
  ].filter((line, index, all) => line || all[index - 1] !== "").join("\n");
}

function notify(ctx: ExtensionCommandContext, text: string, level: "info" | "warning" | "error" = "info"): void {
  if (ctx.hasUI) ctx.ui.notify(text, level); else console.log(text);
}

export function registerRoadmapCommands(pi: ExtensionAPI, runtime: LearningRuntime): void {
  const recommendation = () => recommendRoadmapNext(runtime.roadmapView, runtime.profile, runtime.active);

  pi.registerCommand("learn-goal", {
    description: "设置个性化 ESP32 学习目标",
    handler: async (args, ctx) => {
      let goal = args.trim();
      if (!goal && ctx.mode === "tui") goal = (await ctx.ui.editor("学习目标", runtime.profile.goal))?.trim() ?? "";
      if (!goal) return notify(ctx, "学习目标不能为空", "warning");
      const profile = createProfile(goal);
      const confirmed = ctx.hasUI ? await ctx.ui.confirm("保存学习目标？", `${goal}\n标签：${profile.focusTags.join(", ")}`) : true;
      if (!confirmed) return;
      runtime.profile = profile;
      runtime.roadmap = { ...runtime.roadmap, goal };
      await Promise.all([saveProfile(runtime.root, profile), savePersonalizedRoadmap(runtime.root, runtime.roadmap)]);
      runtime.refreshRoadmap();
      runtime.refreshWidget(ctx);
      notify(ctx, "学习目标已更新");
    },
  });

  pi.registerCommand("learn-roadmap", {
    description: "查看前置依赖和个性化学习路线",
    handler: async (_args, ctx) => {
      const text = formatRoadmapText(runtime.profile, runtime.roadmapView, recommendation(), Boolean(runtime.chapterDraft));
      if (ctx.mode === "tui") await ctx.ui.editor("ESP32 学习路线", text); else console.log(text);
    },
  });

  pi.registerCommand("learn-next", {
    description: "推荐下一学习或待创建章节",
    handler: async (_args, ctx) => notify(ctx, formatRoadmapRecommendation(recommendation())),
  });

  pi.registerCommand("learn-create", {
    description: "根据路线缺口或主题生成一个章节提案",
    handler: async (args, ctx) => {
      const blocked = canCreateChapter(runtime.active, runtime.chapterDraft);
      if (blocked) return notify(ctx, blocked, "warning");
      const next = recommendation();
      const requested = args.trim() || (next.kind === "create" ? next.nodeId ?? "" : "");
      if (!requested) return notify(ctx, "请指定主题，例如 /learn-create FreeRTOS 任务优先级", "warning");
      runtime.chapterBase = await captureChapterBase(runtime.root);
      pi.sendUserMessage(`请使用 esp32-chapter-builder 技能，为“${requested}”设计一个新的学习实验章节。先调用 roadmap_context，最后调用 chapter_record 保存提案，不要直接写正式文件。`);
    },
  });

  pi.registerCommand("learn-create-cancel", {
    description: "丢弃尚未应用的章节提案",
    handler: async (_args, ctx) => {
      if (!runtime.chapterDraft) return notify(ctx, "当前没有章节提案", "warning");
      const confirmed = ctx.hasUI ? await ctx.ui.confirm("丢弃章节提案？", runtime.chapterDraft.title) : true;
      if (!confirmed) return;
      await deleteChapterDraft(runtime.root);
      runtime.chapterDraft = null;
      runtime.chapterBase = null;
      runtime.refreshWidget(ctx);
      notify(ctx, "章节提案已丢弃");
    },
  });

  pi.registerCommand("learn-create-apply", {
    description: "确认创建章节并运行结构与构建验证",
    handler: async (_args, ctx) => {
      if (runtime.active) return notify(ctx, "请先完成当前学习", "warning");
      const proposal = runtime.chapterDraft;
      if (!proposal) return notify(ctx, "没有可应用的章节提案，请先执行 /learn-create", "warning");
      const errors = validateChapterProposal(proposal, runtime.roadmap, runtime.experiments.map((item) => item.key));
      if (errors.length) return notify(ctx, `提案验证失败：\n${errors.join("\n")}`, "error");
      const preview = [`章节：${proposal.title}`, `目标：${proposal.objective}`, `前置：${proposal.prerequisites.join(", ") || "无"}`, `现象：${proposal.observableBehavior}`, `实践：${proposal.exercise}`, `将创建下一个实验编号，共 5 个实验文件并更新两个索引和路线。`].join("\n");
      if (ctx.mode === "tui") await ctx.ui.editor("章节创建预览", preview); else console.log(preview);
      const confirmed = ctx.hasUI ? await ctx.ui.confirm("确认创建并构建？", proposal.title) : true;
      if (!confirmed) return;
      try {
        const applied = await applyChapterProposal(runtime.root, proposal, runtime.chapterBase ?? await captureChapterBase(runtime.root));
        runtime.roadmap = applied.roadmap;
        runtime.experiments = await discoverExperiments(runtime.root);
        runtime.progress = await loadProgress(runtime.root, runtime.experiments);
        runtime.refreshRoadmap();
        const experiment = runtime.experiments.find((item) => item.key === applied.experimentKey)!;
        let structure = "不可用";
        const checker = join(runtime.root, "scripts", "check-experiment.ps1");
        try {
          await access(checker);
          const result = await pi.exec("powershell", ["-ExecutionPolicy", "Bypass", "-File", checker, "-ExperimentDir", applied.directory], { cwd: runtime.root, timeout: 120000, signal: ctx.signal });
          structure = result.code === 0 ? "通过" : `失败：${result.stderr || result.stdout}`;
        } catch { structure = "不可用（已执行内部验证）"; }
        const build = await runtime.runBuild(experiment, ctx.signal);
        runtime.progress.experiments[applied.experimentKey].build = build.status;
        await saveProgress(runtime.root, runtime.progress);
        await deleteChapterDraft(runtime.root);
        runtime.chapterDraft = null;
        runtime.chapterBase = null;
        runtime.refreshWidget(ctx);
        notify(ctx, `章节已创建：${applied.experimentKey}\n结构检查：${structure}\nPlatformIO：${build.status === "passed" ? "通过" : build.status === "failed" ? "失败" : "不可用"}\nWokwi：未验证`, build.status === "passed" ? "info" : "warning");
      } catch (error) {
        notify(ctx, `章节创建失败：${(error as Error).message}`, "error");
      }
    },
  });
}
