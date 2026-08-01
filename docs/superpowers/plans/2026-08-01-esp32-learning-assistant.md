# ESP32 Learning Assistant Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a project-local pi extension and teaching skill that guide fast, experiment-centered ESP32 learning while capturing build evidence and durable Markdown/JSON notes.

**Architecture:** Pure TypeScript modules implement discovery, state, build/Git evidence, deterministic Markdown, commands, and TUI rendering. A project-local pi skill defines the teaching sequence, while two structured tools let the active agent read and update only the recoverable session draft. Durable records are written atomically only after `/learn-finish` confirmation.

**Tech Stack:** pi Extension API, TypeScript loaded by jiti, Node.js 24 built-in test runner with type stripping, PlatformIO CLI, Git CLI, Markdown, JSON.

---

## File Map

- Create `.pi/extensions/esp32-learning-assistant/package.json` — local test command and ESM mode.
- Create `.pi/extensions/esp32-learning-assistant/types.ts` — shared domain types and constants.
- Create `.pi/extensions/esp32-learning-assistant/experiments.ts` — experiment discovery, metadata extraction, and selection helpers.
- Create `.pi/extensions/esp32-learning-assistant/state.ts` — progress/draft loading, validation, backup, and atomic writes.
- Create `.pi/extensions/esp32-learning-assistant/markdown.ts` — deterministic log, review, and dashboard Markdown.
- Create `.pi/extensions/esp32-learning-assistant/build.ts` — PlatformIO execution and bounded diagnostics.
- Create `.pi/extensions/esp32-learning-assistant/git.ts` — read-only experiment snapshot and delta calculation.
- Create `.pi/extensions/esp32-learning-assistant/recommend.ts` — deterministic next-step recommendation.
- Create `.pi/extensions/esp32-learning-assistant/dashboard.ts` — status text, widget, and TUI dashboard component.
- Create `.pi/extensions/esp32-learning-assistant/tools.ts` — `learning_context` and `learning_record` tools.
- Create `.pi/extensions/esp32-learning-assistant/commands.ts` — slash-command workflows.
- Create `.pi/extensions/esp32-learning-assistant/index.ts` — extension composition and lifecycle wiring.
- Create `.pi/extensions/esp32-learning-assistant/tests/*.test.ts` — unit and integration tests for pure modules.
- Create `.pi/skills/esp32-learning-guide/SKILL.md` — concise teaching and quiz protocol.
- Create `learning/README.md` — initial generated-style dashboard.
- Create `learning/progress.json` — schema version 1 with discovered experiments marked unassessed.
- Create `learning/logs/.gitkeep` and `learning/reviews/.gitkeep` — retain empty durable directories.
- Modify `.gitignore` — ignore only `.pi/learning-assistant/` runtime drafts and logs.
- Modify root `README.md` — document installation, commands, and learning-record locations.

## Conventions

- Run extension tests from the repository root:

```bash
npm test --prefix .pi/extensions/esp32-learning-assistant
```

- Test files import `.ts` modules explicitly; Node 24 strips erasable TypeScript syntax.
- Pure modules do not import pi or TUI packages, keeping unit tests independent of global package resolution.
- UI and pi API adapters stay in `index.ts`, `commands.ts`, `tools.ts`, and `dashboard.ts`.
- All persisted timestamps use ISO 8601 UTC. Daily log filenames use the local calendar date passed into the formatter.
- All generated text files use UTF-8 without BOM and LF in memory; Git may apply the user's configured checkout line endings.

### Task 1: Experiment Discovery and Domain Types

**Files:**
- Create: `.pi/extensions/esp32-learning-assistant/package.json`
- Create: `.pi/extensions/esp32-learning-assistant/types.ts`
- Create: `.pi/extensions/esp32-learning-assistant/experiments.ts`
- Test: `.pi/extensions/esp32-learning-assistant/tests/experiments.test.ts`

- [ ] **Step 1: Add the local Node test manifest**

```json
{
  "name": "esp32-learning-assistant",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "node --test tests/*.test.ts"
  }
}
```

- [ ] **Step 2: Write failing discovery tests**

Create tests that build temporary `experiments/01-blink` and `experiments/02-broken` fixtures. Assert that `discoverExperiments(root)` returns both entries in numeric order, extracts `实验 01：LED 闪烁` as `LED 闪烁`, extracts knowledge points from a `**知识点**：GPIO 输出、串口` line, and reports `diagram.json` as missing for the broken entry. Also test `resolveExperiment(experiments, "1")`, `resolveExperiment(experiments, "01-blink")`, `experimentFromCwd(experiments, nestedSourcePath)`, and `experimentFromChangedPaths(experiments, changedPaths)`. The changed-path helper returns an experiment only when all matching changed files belong to exactly one experiment.

Use this assertion shape:

```ts
assert.deepEqual(valid, {
  id: 1,
  key: "01-blink",
  title: "LED 闪烁",
  directory: join(root, "experiments", "01-blink"),
  knowledgePoints: ["GPIO 输出", "串口"],
  missingFiles: [],
});
assert.deepEqual(broken.missingFiles, ["diagram.json"]);
```

- [ ] **Step 3: Run the tests and verify RED**

Run:

```bash
npm test --prefix .pi/extensions/esp32-learning-assistant
```

Expected: FAIL with `ERR_MODULE_NOT_FOUND` for `experiments.ts`.

- [ ] **Step 4: Define shared domain types**

Define these exact unions and interfaces in `types.ts`:

```ts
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
```

- [ ] **Step 5: Implement experiment discovery**

Implement:

```ts
export const REQUIRED_FILES = [
  "platformio.ini",
  "wokwi.toml",
  "diagram.json",
  join("src", "main.cpp"),
  "README.md",
] as const;

export async function discoverExperiments(root: string): Promise<ExperimentInfo[]>;
export function resolveExperiment(items: ExperimentInfo[], input: string): ExperimentInfo | undefined;
export function experimentFromCwd(items: ExperimentInfo[], cwd: string): ExperimentInfo | undefined;
export function experimentFromChangedPaths(
  items: ExperimentInfo[],
  changedPaths: string[],
): ExperimentInfo | undefined;
export async function loadExperimentContext(info: ExperimentInfo): Promise<{
  readme: string;
  source: string;
  diagram: string;
}>;
```

Use `readdir(..., { withFileTypes: true })`, match `/^(\d{2})-(.+)$/`, use `access()` for every required file, and sort by `id` then `key`. Extract the title from the first Markdown H1 by removing `实验 NN` and Chinese/ASCII punctuation. Extract comma-separated knowledge points from a line beginning with `**知识点**` and fall back to the third column of the root README table when that line is absent.

`loadExperimentContext` must reject incomplete experiments with an error listing every missing file.

- [ ] **Step 6: Run tests and verify GREEN**

Run the extension test command. Expected: all experiment tests PASS.

- [ ] **Step 7: Commit**

```bash
git add .pi/extensions/esp32-learning-assistant
git commit -m "Add ESP32 experiment discovery"
```

### Task 2: Progress and Recoverable Draft State

**Files:**
- Create: `.pi/extensions/esp32-learning-assistant/state.ts`
- Test: `.pi/extensions/esp32-learning-assistant/tests/state.test.ts`
- Modify: `.gitignore`

- [ ] **Step 1: Write failing state tests**

Test these behaviors with a temporary repository root:

1. `createInitialProgress(experiments, now)` produces schema version 1, an empty `recentSessions` array, and one `unassessed` entry per valid experiment.
2. `loadProgress` returns initialized state when `learning/progress.json` does not exist.
3. `saveProgress` creates parent directories and writes parseable JSON ending in one newline.
4. `loadProgress` given malformed JSON renames it to `progress.corrupt-<timestamp>.json` and throws `ProgressCorruptError` without creating a replacement.
5. `saveDraft`, `loadDraft`, and `deleteDraft` operate on `.pi/learning-assistant/active-session.json`.
6. `validateMastery(-1)` and `validateMastery(6)` throw; integers 0 through 5 pass.

- [ ] **Step 2: Run tests and verify RED**

Expected: module-not-found failure for `state.ts`.

- [ ] **Step 3: Implement atomic JSON persistence**

Export:

```ts
export class ProgressCorruptError extends Error {
  constructor(public readonly backupPath: string) {
    super(`Learning progress is corrupt; backup created at ${backupPath}`);
    this.name = "ProgressCorruptError";
  }
}

export function createInitialProgress(experiments: ExperimentInfo[], now: string): LearningProgress;
export async function loadProgress(root: string, experiments: ExperimentInfo[]): Promise<LearningProgress>;
export async function saveProgress(root: string, progress: LearningProgress): Promise<void>;
export async function loadDraft(root: string): Promise<ActiveSession | null>;
export async function saveDraft(root: string, draft: ActiveSession): Promise<void>;
export async function deleteDraft(root: string): Promise<void>;
export function validateMastery(value: number): number;
```

Use one private `atomicWrite(path, content)` helper that creates the parent, writes `${path}.${process.pid}.tmp`, and renames it. Merge newly discovered experiments into loaded progress without changing existing entries. Reject unsupported `schemaVersion` values explicitly.

For corrupt JSON, rename before throwing. Generate a filesystem-safe timestamp by replacing `:` and `.` with `-`.

- [ ] **Step 4: Ignore runtime state**

Append only this rule under the cache section:

```gitignore
.pi/learning-assistant/
```

Do not ignore `.pi/extensions`, `.pi/skills`, or `learning/`.

- [ ] **Step 5: Run tests and verify GREEN**

Expected: discovery and state tests all PASS.

- [ ] **Step 6: Commit**

```bash
git add .gitignore .pi/extensions/esp32-learning-assistant
git commit -m "Add learning progress persistence"
```

### Task 3: Deterministic Learning Markdown

**Files:**
- Create: `.pi/extensions/esp32-learning-assistant/markdown.ts`
- Test: `.pi/extensions/esp32-learning-assistant/tests/markdown.test.ts`

- [ ] **Step 1: Write failing Markdown tests**

Create a completed session fixture and assert:

- `renderDailyEntry` includes experiment title, duration, build, simulation, mastery, summary, notes, knowledge points, pitfalls, and next step.
- `appendDailyEntry("", entry)` creates one H1 date heading and one entry.
- Appending a second entry on the same date preserves the first and does not duplicate the H1.
- `renderExperimentReview` replaces the latest summary while retaining all unique pitfalls and observations passed in history.
- `renderLearningReadme` lists every experiment in order and displays `未评估`, `学习中`, or `已完成`.
- Markdown cell content escapes pipe characters and normalizes embedded newlines.

- [ ] **Step 2: Run tests and verify RED**

Expected: module-not-found failure for `markdown.ts`.

- [ ] **Step 3: Implement pure render functions**

Export:

```ts
export interface CompletedSessionView {
  experiment: ExperimentInfo;
  session: ActiveSession;
  finishedAt: string;
  durationMs: number;
  gitChanges: string[];
}

export function renderDailyEntry(view: CompletedSessionView): string;
export function appendDailyEntry(existing: string, date: string, entry: string): string;
export function renderExperimentReview(view: CompletedSessionView, previous: string): string;
export function renderLearningReadme(
  experiments: ExperimentInfo[],
  progress: LearningProgress,
  recent: Array<{ date: string; experimentKey: string; title: string }>,
): string;
```

Daily entries use Chinese headings: `学习目标`, `关键理解`, `验证结果`, `学习笔记`, `问题与踩坑`, `本次变更`, and `下一步`. Empty arrays render `- 无` rather than omitting sections.

The README table columns are `实验`, `状态`, `掌握度`, `构建`, `仿真`, and `最近学习`.

- [ ] **Step 4: Add an atomic durable-record writer**

Export:

```ts
export async function writeCompletedRecords(
  root: string,
  view: CompletedSessionView,
  progress: LearningProgress,
  experiments: ExperimentInfo[],
): Promise<void>;
```

Prepare all target contents before writing. Save the daily log and review first, progress JSON next, and README last. If any write fails, keep the active draft; command code must not call `deleteDraft` unless this function resolves. Reuse an exported `atomicWriteText` helper from `state.ts` so every target uses the same mutation discipline.

- [ ] **Step 5: Run tests and verify GREEN**

Expected: all Markdown tests PASS and no existing tests regress.

- [ ] **Step 6: Commit**

```bash
git add .pi/extensions/esp32-learning-assistant
git commit -m "Generate durable learning records"
```

### Task 4: PlatformIO Build Evidence

**Files:**
- Create: `.pi/extensions/esp32-learning-assistant/build.ts`
- Test: `.pi/extensions/esp32-learning-assistant/tests/build.test.ts`

- [ ] **Step 1: Write failing build tests**

Use temporary executable Node scripts as fake commands. Test:

- Exit 0 returns `status: "passed"` and includes `SUCCESS` in the summary.
- Exit 1 returns `status: "failed"`, preserves the final diagnostic lines, and records exit code 1.
- Missing executable returns `status: "unavailable"` and exit code `null`.
- A 3,000-line output is truncated to at most 120 lines and 16 KiB, with a truncation notice.
- The full combined output is written below `.pi/learning-assistant/build-logs/` when a runtime directory is supplied.

- [ ] **Step 2: Run tests and verify RED**

Expected: module-not-found failure for `build.ts`.

- [ ] **Step 3: Implement command execution**

Export:

```ts
export interface ExecResult {
  stdout: string;
  stderr: string;
  code: number;
}

export type ExecCommand = (
  command: string,
  args: string[],
  options: { cwd: string; signal?: AbortSignal; timeout: number },
) => Promise<ExecResult>;

export async function runPlatformioBuild(options: {
  experiment: ExperimentInfo;
  runtimeRoot: string;
  exec: ExecCommand;
  signal?: AbortSignal;
  now?: () => Date;
}): Promise<BuildResult>;

export function summarizeBuildOutput(output: string, maxLines?: number, maxBytes?: number): string;
```

Invoke exactly `exec("pio", ["run"], { cwd: experiment.directory, signal, timeout: 180000 })`. Classify thrown `ENOENT` errors as unavailable and rethrow cancellation errors. Keep the tail because compiler/linker diagnostics and PlatformIO's success line occur near the end.

- [ ] **Step 4: Run tests and verify GREEN**

Expected: build tests PASS.

- [ ] **Step 5: Commit**

```bash
git add .pi/extensions/esp32-learning-assistant
git commit -m "Capture PlatformIO build evidence"
```

### Task 5: Read-only Git Snapshots and Recommendations

**Files:**
- Create: `.pi/extensions/esp32-learning-assistant/git.ts`
- Create: `.pi/extensions/esp32-learning-assistant/recommend.ts`
- Test: `.pi/extensions/esp32-learning-assistant/tests/git.test.ts`
- Test: `.pi/extensions/esp32-learning-assistant/tests/recommend.test.ts`

- [ ] **Step 1: Write failing Git tests**

Initialize a temporary Git repository, commit an experiment file, leave one pre-existing modification, capture a snapshot, then create another file and modify the same source again. Assert that `diffSnapshot` reports the new file and changed-after-start source while exposing the source's pre-existing fingerprint separately. Assert that no Git-mutating command is executed.

The snapshot `files` map should use repository-relative slash-separated paths and values containing porcelain status plus object/worktree fingerprints.

- [ ] **Step 2: Write failing recommendation tests**

Assert this priority:

1. Active session returns its first unresolved completion gap or `继续理解 <title> 的核心概念`.
2. With no active session, the lowest-ID unassessed experiment is recommended.
3. A completed experiment with unknown build/simulation is recommended only after all new experiments are assessed.
4. A low-mastery completed experiment is returned as optional review only after new and unverified work.

- [ ] **Step 3: Run tests and verify RED**

Expected: module-not-found failures for `git.ts` and `recommend.ts`.

- [ ] **Step 4: Implement Git evidence**

Export:

```ts
export type GitExec = (args: string[], cwd: string) => Promise<string>;

export async function captureGitSnapshot(
  repoRoot: string,
  experiment: ExperimentInfo,
  execGit: GitExec,
  now?: () => Date,
): Promise<GitSnapshot>;

export async function diffGitSnapshot(
  repoRoot: string,
  experiment: ExperimentInfo,
  before: GitSnapshot,
  execGit: GitExec,
): Promise<{ changedDuringSession: string[]; preExisting: string[] }>;
```

Only execute read commands: `git status --porcelain=v1 --untracked-files=all -- <experiment-relative-path>`, `git diff --no-ext-diff --binary -- <path>`, and file reads/hashes. Never execute `add`, `commit`, `stash`, `reset`, `restore`, `checkout`, `clean`, or `rm`.

- [ ] **Step 5: Implement deterministic recommendations**

Export:

```ts
export interface Recommendation {
  kind: "continue" | "new" | "verify" | "review" | "complete";
  experimentKey?: string;
  text: string;
}

export function recommendNext(
  experiments: ExperimentInfo[],
  progress: LearningProgress,
  active: ActiveSession | null,
): Recommendation;
```

Sort by experiment ID and use the approved priority. Do not store due dates.

- [ ] **Step 6: Run tests and verify GREEN**

Expected: all Git and recommendation tests PASS.

- [ ] **Step 7: Commit**

```bash
git add .pi/extensions/esp32-learning-assistant
git commit -m "Add learning evidence and recommendations"
```

### Task 6: Structured Agent Tools

**Files:**
- Create: `.pi/extensions/esp32-learning-assistant/tools.ts`
- Test: `.pi/extensions/esp32-learning-assistant/tests/record.test.ts`

- [ ] **Step 1: Extract and test draft update logic**

Before registering pi tools, write failing tests for a pure function:

```ts
export type LearningRecordInput =
  | { action: "concept"; text: string }
  | { action: "note"; kind: NoteKind; text: string }
  | { action: "quiz"; score: number; total: number; strengths: string[]; gaps: string[] }
  | { action: "completion"; summary: string; knowledgePoints: string[]; pitfalls: string[]; nextStep: string };

export function applyLearningRecord(
  session: ActiveSession,
  input: LearningRecordInput,
  now: string,
): ActiveSession;
```

Assert immutable updates, blank-text rejection, quiz range validation, note category preservation, and completion phase transition to `finishing`.

- [ ] **Step 2: Run tests and verify RED**

Expected: `applyLearningRecord` is missing.

- [ ] **Step 3: Implement the pure updater and tool registration**

Export:

```ts
export interface ToolServices {
  getSession(): ActiveSession | null;
  getExperiment(): ExperimentInfo | null;
  saveSession(session: ActiveSession): Promise<void>;
  loadContext(experiment: ExperimentInfo): Promise<{ readme: string; source: string; diagram: string }>;
}

export function registerLearningTools(pi: ExtensionAPI, services: ToolServices): void;
```

Register:

- `learning_context` with an empty object schema. Return active metadata and bounded experiment context; omit full `diagram.json` if it exceeds 8 KiB.
- `learning_record` with `action` as `StringEnum(["concept", "note", "quiz", "completion"])` and optional action-specific fields. Validate fields in `execute`, call `applyLearningRecord`, and persist through `withFileMutationQueue` in the service's `saveSession` implementation.

Set `promptSnippet` and name both tools explicitly in every `promptGuidelines` bullet. Tool results should contain a one-line status and the updated draft in `details`, not the entire source context.

- [ ] **Step 4: Run tests and verify GREEN**

Expected: pure record tests PASS. Importing `tools.ts` itself is covered later through pi reload smoke testing because it has runtime pi imports.

- [ ] **Step 5: Commit**

```bash
git add .pi/extensions/esp32-learning-assistant
git commit -m "Add structured learning tools"
```

### Task 7: Core Commands for Starting, Status, Notes, and Builds

**Files:**
- Create: `.pi/extensions/esp32-learning-assistant/commands.ts`
- Create: `.pi/extensions/esp32-learning-assistant/index.ts`
- Test: `.pi/extensions/esp32-learning-assistant/tests/status.test.ts`

- [ ] **Step 1: Write failing status-format tests**

Extract a pure `formatLearningStatus` function and assert exact Chinese output for active and inactive states. Active output must include experiment, phase, elapsed minutes, build, simulation, note count, mastery, and recommendation. Inactive output must include assessed/total counts and the next recommendation.

- [ ] **Step 2: Run tests and verify RED**

Expected: status formatter is missing.

- [ ] **Step 3: Define the runtime service boundary**

In `commands.ts`, define:

```ts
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
}

export function formatLearningStatus(runtime: LearningRuntime, now?: Date): string;
export function registerLearningCommands(pi: ExtensionAPI, runtime: LearningRuntime): void;
```

- [ ] **Step 4: Implement `/learn-start`**

The handler must:

1. Refuse silently replacing an active draft; offer `继续当前学习`, `结束后再开始`, or `丢弃草稿` in TUI mode.
2. Resolve an explicit ID/key first, then cwd, then a unique experiment from read-only `git status --porcelain` changed paths, then interactive selection.
3. Reject incomplete experiments with all missing paths.
4. Confirm inferred choices.
5. create an `ActiveSession` with `phase: "introduction"`, `simulation: "not_checked"`, and a read-only Git snapshot.
6. save it immediately, set `progress.experiments[key].status` to `learning` in memory, and set the pi session name to `学习 NN：标题`.
7. call `pi.sendUserMessage` with a concise request to load `esp32-learning-guide`, call `learning_context`, and begin the fast introduction.

- [ ] **Step 5: Implement `/learn-status`, `/learn-note`, and `/learn-build`**

- `/learn-status` displays the pure formatter through `ctx.ui.notify` or a text custom message.
- `/learn-note` accepts `kind:text` prefixes (`insight:`, `question:`, `pitfall:`, `observation:`), defaulting to observation. With no argument in TUI mode, use `ctx.ui.editor`.
- `/learn-build` requires an active session, sets phase `build`, runs the build, persists it, refreshes the widget, and reports passed/failed/unavailable without claiming Wokwi status.

- [ ] **Step 6: Compose lifecycle in `index.ts`**

The default extension factory must:

1. On `session_start`, verify project trust, discover experiments, load progress, load a draft, offer resume/discard in TUI, then render the widget.
2. Register tools and commands against one mutable runtime object.
3. Use `pi.exec("git", args, { cwd: root })` and `pi.exec("pio", ["run"], ...)` adapters.
4. On `session_shutdown`, persist an active draft and clear the widget/status.
5. On `session_tree`, reload draft state so session navigation does not leave stale UI.

Do not start watchers, timers, sockets, or child processes in the factory.

- [ ] **Step 7: Run tests and perform a pi reload smoke check**

Run unit tests, then from the worktree start pi interactively and execute `/reload`. Expected: no extension load error and `/learn-status` appears in command completion. Exit without starting a learning session.

- [ ] **Step 8: Commit**

```bash
git add .pi/extensions/esp32-learning-assistant
git commit -m "Add core learning session commands"
```

### Task 8: Quiz, Completion, and Optional Review Commands

**Files:**
- Modify: `.pi/extensions/esp32-learning-assistant/commands.ts`
- Modify: `.pi/extensions/esp32-learning-assistant/markdown.ts`
- Test: `.pi/extensions/esp32-learning-assistant/tests/completion.test.ts`

- [ ] **Step 1: Write failing completion tests**

Test a pure function:

```ts
export function completeProgress(
  progress: LearningProgress,
  experiment: ExperimentInfo,
  session: ActiveSession,
  finishedAt: string,
): LearningProgress;
```

Assert it returns a new object, changes status to completed, increments `sessionCount` once, copies mastery/build/simulation/knowledge points, updates timestamps, and prepends a `recentSessions` item while retaining at most 20 items. Assert it rejects a session without `completion` or mastery.

- [ ] **Step 2: Run tests and verify RED**

Expected: `completeProgress` is missing.

- [ ] **Step 3: Implement `/learn-quiz`**

Require an active session, set phase to `quiz`, persist, and send a user message instructing the active agent to follow the skill, ask three to five questions one at a time, give concise feedback, and call `learning_record` with `action: "quiz"` at the end. Do not make a nested model API call.

- [ ] **Step 4: Implement `/learn-finish`**

The command flow is:

1. Require an active session.
2. Ask simulation status using `ctx.ui.select` with `通过`, `失败`, `未验证`; non-TUI users pass `passed|failed|not_checked` arguments or default to `not_checked` with an explicit notice.
3. Ask mastery using a six-option selector labeled with the approved scale.
4. Ask optional reflection through `ctx.ui.editor`.
5. Compute Git delta without modifying the repository.
6. If no structured completion exists, send a user message asking the agent to create one through `learning_record` and instruct the user to rerun `/learn-finish`; do not write durable files yet.
7. Render the exact Markdown preview.
8. Ask `确认写入学习记录？`.
9. On confirmation, call `completeProgress`, `writeCompletedRecords`, then delete the draft and refresh runtime/UI.
10. On cancellation or write error, preserve the draft.

- [ ] **Step 5: Implement `/learn-review`**

Resolve an explicit experiment or open a selector. If its review file exists, send a user message asking the agent for a short refresher and one or two check questions based on that file. If it does not exist, explain that the experiment needs a completed learning session first. Do not create schedules or due dates.

- [ ] **Step 6: Run tests and verify GREEN**

Expected: completion and all prior tests PASS.

- [ ] **Step 7: Commit**

```bash
git add .pi/extensions/esp32-learning-assistant
git commit -m "Complete learning session workflow"
```

### Task 9: Widget and Dashboard

**Files:**
- Create: `.pi/extensions/esp32-learning-assistant/dashboard.ts`
- Modify: `.pi/extensions/esp32-learning-assistant/commands.ts`
- Modify: `.pi/extensions/esp32-learning-assistant/index.ts`
- Test: `.pi/extensions/esp32-learning-assistant/tests/dashboard.test.ts`

- [ ] **Step 1: Write failing dashboard model tests**

Test a pure `createDashboardModel` function. Assert counts, sorted rows, current marker, Chinese labels, recent-session ordering, and recommendation. Test `renderDashboardText(model)` at narrow and wide widths and ensure no line exceeds the requested visible width when ANSI is absent.

- [ ] **Step 2: Run tests and verify RED**

Expected: dashboard model functions are missing.

- [ ] **Step 3: Implement pure dashboard model and text rendering**

Export:

```ts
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
}

export function createDashboardModel(runtime: LearningRuntime): DashboardModel;
export function renderDashboardText(model: DashboardModel, width?: number): string;
export function renderWidgetLines(runtime: LearningRuntime, now?: Date): string[];
```

Keep the widget to three lines. Use `未知`, `通过`, `失败`, `不可用`, and `未验证` consistently.

- [ ] **Step 4: Implement the TUI dashboard component**

Use `ctx.ui.custom()` only when `ctx.mode === "tui"`. The component must support Up/Down scrolling and Escape/Ctrl+C close. Render a title, summary counts, rows, recommendation, and key hint. Use `truncateToWidth` and current theme colors. Text fallback calls `renderDashboardText`.

- [ ] **Step 5: Register `/learn-dashboard` and refresh widget events**

Register the command, call `ctx.ui.setWidget("esp32-learning", renderWidgetLines(runtime))` when active, and clear it when inactive. Refresh after start, note, build, quiz record, finish, draft resume, and draft discard.

- [ ] **Step 6: Run tests and perform TUI smoke testing**

Expected: all tests PASS. In pi, `/learn-dashboard` opens and closes without corrupting the editor; `/learn-start 1` creates a three-line widget.

- [ ] **Step 7: Commit**

```bash
git add .pi/extensions/esp32-learning-assistant
git commit -m "Add learning dashboard and widget"
```

### Task 10: Teaching Skill and Initial Learning Records

**Files:**
- Create: `.pi/skills/esp32-learning-guide/SKILL.md`
- Create: `learning/progress.json`
- Create: `learning/README.md`
- Create: `learning/logs/.gitkeep`
- Create: `learning/reviews/.gitkeep`
- Test: `.pi/extensions/esp32-learning-assistant/tests/repository.test.ts`

- [ ] **Step 1: Write failing repository integration tests**

Against the real repository root, assert:

- Every discovered experiment has all five required files.
- At least experiments `01-blink` and `20-led-running` are found; any newer valid experiment is accepted automatically.
- `learning/progress.json` has schema version 1, an empty `recentSessions` array, and exactly one key for every discovered experiment.
- Every initial entry is `unassessed`, with null mastery and no claimed build/simulation success.
- The skill frontmatter name is `esp32-learning-guide` and has a non-empty description.

- [ ] **Step 2: Run tests and verify RED**

Expected: missing skill and learning files cause failures.

- [ ] **Step 3: Write the teaching skill**

Use this frontmatter:

```yaml
---
name: esp32-learning-guide
description: Guides fast, experiment-centered learning for this ESP32 Wokwi repository. Use when starting, explaining, quizzing, summarizing, or briefly reviewing an ESP32 experiment through the learning assistant.
---
```

The skill must require:

- Call `learning_context` before teaching.
- Start with practical purpose and a small mental model.
- Tie claims to `README.md`, `src/main.cpp`, and `diagram.json`.
- Prefer one 5-to-15-minute observation task over broad theory.
- Explain expected serial/LED evidence.
- Ask focused follow-ups rather than dumping a textbook chapter.
- Use `learning_record` for durable draft concepts, notes, quiz outcomes, and completion summaries.
- Never claim build or Wokwi success without recorded evidence.
- Never edit firmware unless the user explicitly asks.
- During quiz, ask one question at a time and finish after three to five questions.
- During completion, keep the summary concise and name one practical next step.

- [ ] **Step 4: Generate initial progress and README**

Run a small one-off Node script importing `discoverExperiments`, `createInitialProgress`, and `renderLearningReadme`. Use the current timestamp only for top-level `updatedAt`; leave every experiment `lastStudiedAt` null. Write UTF-8 without BOM.

- [ ] **Step 5: Run tests and verify GREEN**

Expected: repository integration and all unit tests PASS.

- [ ] **Step 6: Commit**

```bash
git add .pi/skills learning .pi/extensions/esp32-learning-assistant
git commit -m "Add ESP32 teaching skill and learning records"
```

### Task 11: Documentation and End-to-End Validation

**Files:**
- Modify: `README.md`
- Create: `.pi/extensions/esp32-learning-assistant/README.md`
- Modify: `.pi/extensions/esp32-learning-assistant/package.json`

- [ ] **Step 1: Document user workflow**

Add a root `学习助手` section that explains project trust, `/reload`, durable versus temporary data, and this shortest path:

```text
/learn-start 1
/learn-note PWM 通过占空比改变平均功率
/learn-build
/learn-quiz
/learn-finish
/learn-dashboard
```

State clearly that Wokwi results are manually confirmed and no Git commit or firmware edit is automatic.

- [ ] **Step 2: Document extension maintenance**

The extension README must cover module responsibilities, commands, data schema version, running tests, adding fields through a schema migration, and TUI/non-TUI behavior.

Add a `test:coverage` script:

```json
"test:coverage": "node --test --experimental-test-coverage tests/*.test.ts"
```

- [ ] **Step 3: Run complete automated verification**

Run:

```bash
npm test --prefix .pi/extensions/esp32-learning-assistant
npm run test:coverage --prefix .pi/extensions/esp32-learning-assistant
git diff --check
```

Expected: all tests PASS, coverage command exits 0, and `git diff --check` prints nothing.

- [ ] **Step 4: Run firmware baseline validation**

From the latest experiment present in this worktree, run:

```bash
pio run
```

Expected: `[SUCCESS]`. Generated `.pio/` remains ignored.

- [ ] **Step 5: Run pi command acceptance flow**

Start pi from the worktree and verify:

1. `/reload` discovers the extension and skill.
2. `/learn-status` reports the discovered experiment count.
3. `/learn-start 1` creates a draft and widget without editing firmware.
4. `/learn-note observation:LED 每 500ms 翻转` persists the draft.
5. `/learn-build` captures a successful build.
6. `/learn-quiz` sends the expected guided prompt.
7. `/learn-finish` preserves the draft if preview is cancelled.
8. Confirming finish writes all four durable record targets and clears the draft.
9. `/learn-dashboard` renders and closes correctly.
10. `git status --short` contains only intentional source/record changes and no `.pio`, runtime draft, cache, or compile database.

Use an unassessed experiment for the acceptance run. If the user's uncommitted experiment 21 is not present in the isolated worktree, use the latest committed experiment; after integration, the scanner will discover experiment 21 automatically.

- [ ] **Step 6: Commit documentation**

```bash
git add README.md .pi/extensions/esp32-learning-assistant/README.md .pi/extensions/esp32-learning-assistant/package.json
git commit -m "Document ESP32 learning assistant"
```

- [ ] **Step 7: Final branch verification**

Run:

```bash
git status --short --branch
git log --oneline --decorate -12
```

Expected: clean feature branch with focused commits for discovery, state, records, build, Git/recommendations, tools, commands, completion, UI, skill/data, and documentation.
