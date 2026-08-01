import { StringEnum } from "@earendil-works/pi-ai";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Type } from "typebox";
import { prepareChapterRecord } from "./chapter-record.ts";
import { validateChapterProposal } from "./chapter-validator.ts";
import type { ChapterProposal, ExperimentInfo, LearnerProfile, LearningRoadmap, RoadmapViewNode } from "./types.ts";
import type { RoadmapRecommendation } from "./recommend.ts";

export interface RoadmapToolServices {
  getProfile(): LearnerProfile;
  getRoadmap(): LearningRoadmap;
  getView(): RoadmapViewNode[];
  getRecommendation(): RoadmapRecommendation;
  getExperiments(): ExperimentInfo[];
  getDraft(): ChapterProposal | null;
  saveDraft(proposal: ChapterProposal): Promise<void>;
  onUpdated?(): void;
}

const filesSchema = Type.Object({ platformioIni: Type.String(), wokwiToml: Type.String(), diagramJson: Type.String(), mainCpp: Type.String(), readme: Type.String() });
const proposalSchema = Type.Object({
  schemaVersion: Type.Literal(1), title: Type.String(), slug: Type.String(), objective: Type.String(), rationale: Type.String(),
  phase: StringEnum(["foundations", "io-and-timing", "interrupts", "concurrency", "reliability-and-power", "applications"] as const),
  prerequisites: Type.Array(Type.String()), concepts: Type.Array(Type.String()), tags: Type.Array(Type.String()), observableBehavior: Type.String(), exercise: Type.String(), pitfalls: Type.Array(Type.String()), routeAfter: Type.Union([Type.String(), Type.Null()]), files: filesSchema,
});

export function registerRoadmapTools(pi: ExtensionAPI, services: RoadmapToolServices): void {
  pi.registerTool({
    name: "roadmap_context", label: "Roadmap Context", description: "Read the learner goal, prerequisite-aware ESP32 roadmap, recommendation, existing experiments, and pending chapter proposal.",
    promptSnippet: "Read ESP32 curriculum and chapter generation context",
    promptGuidelines: ["Use roadmap_context before proposing a new ESP32 learning chapter."], parameters: Type.Object({}),
    async execute() {
      const profile = services.getProfile();
      const view = services.getView();
      const recommendation = services.getRecommendation();
      const experiments = services.getExperiments().map((item) => ({ key: item.key, title: item.title, knowledgePoints: item.knowledgePoints }));
      return {
        content: [{ type: "text", text: JSON.stringify({ profile, roadmap: view, recommendation, experiments, pendingDraft: services.getDraft() ? { slug: services.getDraft()!.slug, title: services.getDraft()!.title } : null, rules: { oneConcept: true, files: ["platformio.ini", "wokwi.toml", "diagram.json", "src/main.cpp", "README.md"], numericId: "Use NN placeholder; extension assigns final ID" } }, null, 2) }],
        details: { nodeCount: view.length, experimentCount: experiments.length },
      };
    },
  });

  pi.registerTool({
    name: "chapter_record", label: "Chapter Record", description: "Validate and save one recoverable ESP32 chapter proposal without creating formal experiment files.",
    promptSnippet: "Save a validated ESP32 chapter proposal draft",
    promptGuidelines: ["Use chapter_record exactly once after roadmap_context when proposing a new ESP32 experiment chapter.", "Never use chapter_record to claim build or Wokwi success."], parameters: proposalSchema,
    async execute(_id, params) {
      const proposal = prepareChapterRecord(services.getDraft(), params as ChapterProposal);
      const errors = validateChapterProposal(proposal, services.getRoadmap(), services.getExperiments().map((item) => item.key));
      if (errors.length) throw new Error(`Invalid chapter proposal: ${errors.join("; ")}`);
      await services.saveDraft(proposal);
      services.onUpdated?.();
      return { content: [{ type: "text", text: `Chapter proposal saved: ${proposal.title}. Run /learn-create-apply to preview and create it.` }], details: { proposal } };
    },
  });
}
