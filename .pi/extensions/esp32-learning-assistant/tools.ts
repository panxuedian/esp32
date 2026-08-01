import { StringEnum } from "@earendil-works/pi-ai";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Type, type Static } from "typebox";
import { applyLearningRecord, type LearningRecordInput } from "./record.ts";
import type { ActiveSession, ExperimentInfo, NoteKind } from "./types.ts";

export interface ToolServices {
  getSession(): ActiveSession | null;
  getExperiment(): ExperimentInfo | null;
  saveSession(session: ActiveSession): Promise<void>;
  loadContext(experiment: ExperimentInfo): Promise<{ readme: string; source: string; diagram: string }>;
  onSessionUpdated?(): void;
}

const recordParameters = Type.Object({
  action: StringEnum(["concept", "note", "quiz", "completion"] as const),
  text: Type.Optional(Type.String()),
  kind: Type.Optional(StringEnum(["insight", "question", "pitfall", "observation"] as const)),
  score: Type.Optional(Type.Integer()),
  total: Type.Optional(Type.Integer()),
  strengths: Type.Optional(Type.Array(Type.String())),
  gaps: Type.Optional(Type.Array(Type.String())),
  summary: Type.Optional(Type.String()),
  knowledgePoints: Type.Optional(Type.Array(Type.String())),
  pitfalls: Type.Optional(Type.Array(Type.String())),
  nextStep: Type.Optional(Type.String()),
});

function recordInput(params: Static<typeof recordParameters>): LearningRecordInput {
  if (params.action === "concept") return { action: "concept", text: params.text ?? "" };
  if (params.action === "note") {
    return { action: "note", kind: (params.kind ?? "observation") as NoteKind, text: params.text ?? "" };
  }
  if (params.action === "quiz") {
    return {
      action: "quiz",
      score: params.score ?? -1,
      total: params.total ?? 0,
      strengths: params.strengths ?? [],
      gaps: params.gaps ?? [],
    };
  }
  return {
    action: "completion",
    summary: params.summary ?? "",
    knowledgePoints: params.knowledgePoints ?? [],
    pitfalls: params.pitfalls ?? [],
    nextStep: params.nextStep ?? "",
  };
}

export function registerLearningTools(pi: ExtensionAPI, services: ToolServices): void {
  pi.registerTool({
    name: "learning_context",
    label: "Learning Context",
    description: "Read the active ESP32 learning session and bounded experiment README, source, and circuit context.",
    promptSnippet: "Read the active ESP32 experiment learning context",
    promptGuidelines: [
      "Use learning_context before explaining, quizzing, reviewing, or summarizing the active ESP32 experiment.",
    ],
    parameters: Type.Object({}),
    async execute() {
      const session = services.getSession();
      const experiment = services.getExperiment();
      if (!session || !experiment) throw new Error("No active ESP32 learning session");
      const context = await services.loadContext(experiment);
      const diagram = Buffer.byteLength(context.diagram, "utf8") > 8192
        ? `${context.diagram.slice(0, 8192)}\n[diagram truncated]`
        : context.diagram;
      return {
        content: [{
          type: "text",
          text: [
            `Experiment: ${experiment.key} ${experiment.title}`,
            `Phase: ${session.phase}`,
            "\n<README>\n" + context.readme + "\n</README>",
            "\n<SOURCE>\n" + context.source + "\n</SOURCE>",
            "\n<DIAGRAM>\n" + diagram + "\n</DIAGRAM>",
          ].join("\n"),
        }],
        details: { experimentKey: experiment.key, phase: session.phase },
      };
    },
  });

  pi.registerTool({
    name: "learning_record",
    label: "Learning Record",
    description: "Update only the recoverable active learning draft with a concept, note, quiz result, or completion summary.",
    promptSnippet: "Record structured ESP32 learning outcomes in the active draft",
    promptGuidelines: [
      "Use learning_record to save concise concepts, useful notes, final quiz outcomes, and completion summaries during an active ESP32 learning session.",
      "Never use learning_record to claim build or Wokwi success; those results come from explicit verification.",
    ],
    parameters: recordParameters,
    async execute(_toolCallId, params) {
      const current = services.getSession();
      if (!current) throw new Error("No active ESP32 learning session");
      const updated = applyLearningRecord(current, recordInput(params), new Date().toISOString());
      await services.saveSession(updated);
      services.onSessionUpdated?.();
      return {
        content: [{ type: "text", text: `Learning draft updated: ${params.action}` }],
        details: { action: params.action, session: updated },
      };
    },
  });
}
