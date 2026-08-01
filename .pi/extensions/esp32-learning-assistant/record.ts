import type { ActiveSession, NoteKind } from "./types.ts";

export type LearningRecordInput =
  | { action: "concept"; text: string }
  | { action: "note"; kind: NoteKind; text: string }
  | { action: "quiz"; score: number; total: number; strengths: string[]; gaps: string[] }
  | { action: "completion"; summary: string; knowledgePoints: string[]; pitfalls: string[]; nextStep: string };

function required(value: string, name: string): string {
  const trimmed = value.trim();
  if (!trimmed) throw new Error(`${name} cannot be blank`);
  return trimmed;
}

export function applyLearningRecord(
  session: ActiveSession,
  input: LearningRecordInput,
  now: string,
): ActiveSession {
  if (input.action === "concept") {
    return {
      ...session,
      phase: "exploration",
      notes: [...session.notes, { kind: "insight", text: required(input.text, "text"), createdAt: now }],
    };
  }
  if (input.action === "note") {
    return {
      ...session,
      notes: [...session.notes, { kind: input.kind, text: required(input.text, "text"), createdAt: now }],
    };
  }
  if (input.action === "quiz") {
    if (!Number.isInteger(input.total) || input.total < 1) throw new Error("Quiz total must be a positive integer");
    if (!Number.isInteger(input.score) || input.score < 0 || input.score > input.total) {
      throw new Error("Quiz score must be an integer between zero and total");
    }
    return {
      ...session,
      phase: "quiz",
      quiz: {
        score: input.score,
        total: input.total,
        strengths: input.strengths.map((item) => item.trim()).filter(Boolean),
        gaps: input.gaps.map((item) => item.trim()).filter(Boolean),
        recordedAt: now,
      },
    };
  }
  return {
    ...session,
    phase: "finishing",
    completion: {
      summary: required(input.summary, "summary"),
      knowledgePoints: input.knowledgePoints.map((item) => item.trim()).filter(Boolean),
      pitfalls: input.pitfalls.map((item) => item.trim()).filter(Boolean),
      nextStep: required(input.nextStep, "nextStep"),
    },
  };
}
