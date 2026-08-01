export type ExperimentStatus = "unassessed" | "learning" | "completed";
export type VerificationStatus = "unknown" | "passed" | "failed" | "unavailable";
export type SimulationStatus = "not_checked" | "passed" | "failed";
export type NoteKind = "insight" | "question" | "pitfall" | "observation";

export interface ExperimentInfo {
  id: number;
  key: string;
  title: string;
  directory: string;
  knowledgePoints: string[];
  missingFiles: string[];
}

export interface LearningNote {
  kind: NoteKind;
  text: string;
  createdAt: string;
}

export interface BuildResult {
  status: Exclude<VerificationStatus, "unknown">;
  startedAt: string;
  finishedAt: string;
  durationMs: number;
  exitCode: number | null;
  summary: string;
  logPath?: string;
}

export interface GitSnapshot {
  capturedAt: string;
  files: Record<string, string>;
}

export interface QuizResult {
  score: number;
  total: number;
  strengths: string[];
  gaps: string[];
  recordedAt: string;
}

export interface CompletionDraft {
  summary: string;
  knowledgePoints: string[];
  pitfalls: string[];
  nextStep: string;
}

export interface ActiveSession {
  schemaVersion: 1;
  experimentKey: string;
  startedAt: string;
  phase: "introduction" | "exploration" | "build" | "quiz" | "finishing";
  notes: LearningNote[];
  build: BuildResult | null;
  simulation: SimulationStatus;
  mastery: number | null;
  reflection: string;
  quiz: QuizResult | null;
  completion: CompletionDraft | null;
  gitStart: GitSnapshot | null;
}

export interface ExperimentProgress {
  status: ExperimentStatus;
  mastery: number | null;
  lastStudiedAt: string | null;
  sessionCount: number;
  build: VerificationStatus;
  simulation: SimulationStatus;
  knowledgePoints: string[];
}

export interface LearningSessionSummary {
  finishedAt: string;
  experimentKey: string;
  title: string;
  mastery: number;
}

export interface LearningProgress {
  schemaVersion: 1;
  updatedAt: string;
  experiments: Record<string, ExperimentProgress>;
  recentSessions: LearningSessionSummary[];
}

export type RoadmapPhase = "foundations" | "io-and-timing" | "interrupts" | "concurrency" | "reliability-and-power" | "applications";
export type RoadmapNodeSource = "core" | "ai";
export type RoadmapNodeState = "completed" | "learning" | "available" | "locked" | "planned";

export interface RoadmapNode {
  id: string;
  title: string;
  phase: RoadmapPhase;
  prerequisites: string[];
  concepts: string[];
  tags: string[];
  experimentKey: string | null;
  source: RoadmapNodeSource;
}

export interface LearningRoadmap {
  schemaVersion: 1;
  baseVersion: number;
  goal: string;
  nodes: RoadmapNode[];
}

export interface RoadmapViewNode extends RoadmapNode {
  state: RoadmapNodeState;
  unmetPrerequisites: string[];
}

export interface LearnerProfile {
  schemaVersion: 1;
  goal: string;
  focusTags: string[];
  updatedAt: string;
}

export interface ChapterFiles {
  platformioIni: string;
  wokwiToml: string;
  diagramJson: string;
  mainCpp: string;
  readme: string;
}

export interface ChapterProposal {
  schemaVersion: 1;
  title: string;
  slug: string;
  objective: string;
  rationale: string;
  phase: RoadmapPhase;
  prerequisites: string[];
  concepts: string[];
  tags: string[];
  observableBehavior: string;
  exercise: string;
  pitfalls: string[];
  routeAfter: string | null;
  files: ChapterFiles;
}
