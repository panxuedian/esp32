# ESP32 Learning Assistant Design

## Summary

Build a project-local pi extension named `esp32-learning-assistant` for this ESP32 experiment repository. It should help the learner understand unfamiliar concepts quickly, connect those concepts to an existing experiment, build and observe the experiment, capture concise notes, and save a durable learning summary.

The assistant will use a hybrid architecture:

- A pi extension owns deterministic behavior: commands, project scanning, state, file writes, build execution, Git snapshots, widgets, and the dashboard.
- A project-local pi skill owns the teaching workflow: concept introduction, code-guided explanation, lightweight quiz, and summary format.
- The active pi model performs explanations through the normal agent conversation. The extension will not bind learning features to a separate fixed model.

Review is intentionally secondary. The assistant may identify weak topics for optional review, but it will prioritize learning new concepts and will not implement a complex spaced-repetition system.

## Goals

1. Let the learner start an experiment-focused learning session in one command.
2. Produce a short, practical introduction before presenting detailed theory.
3. Connect explanations directly to the experiment's README, source code, and Wokwi circuit.
4. Capture PlatformIO build results and user-confirmed Wokwi results.
5. Preserve notes and summaries as readable Markdown plus structured JSON.
6. Show the current session and repository-wide learning progress in pi's TUI.
7. Avoid modifying firmware or committing Git changes without an explicit user request.
8. Recover an unfinished learning draft after pi exits unexpectedly.

## Non-goals

- A web dashboard or graphical charting system.
- Automatic control or detection of the Wokwi VS Code extension.
- A strict examination or certification system.
- A complex SM-2 or calendar-driven spaced-repetition engine.
- Automatic firmware edits, Git commits, resets, stashes, or cleanup.
- Inferring that an existing experiment has already been learned merely because it exists.

## Chosen Approach

### Hybrid extension and skill

A pure extension would make state management reliable but would embed teaching prompts deeply in TypeScript. A pure skill would make the pedagogy easy to change but would provide weak persistence, build capture, and UI integration. The hybrid approach keeps those responsibilities separate:

- TypeScript modules expose stable commands and persistence APIs.
- `SKILL.md` defines how the agent teaches and evaluates understanding.
- Structured extension tools allow the agent to return summaries and quiz outcomes without parsing arbitrary prose.

This structure makes the teaching process easy to revise without risking progress data or command behavior.

## Repository Layout

```text
.pi/
├── extensions/
│   └── esp32-learning-assistant/
│       ├── index.ts
│       ├── commands.ts
│       ├── state.ts
│       ├── experiments.ts
│       ├── build.ts
│       ├── dashboard.ts
│       ├── markdown.ts
│       └── types.ts
├── skills/
│   └── esp32-learning-guide/
│       └── SKILL.md
└── learning-assistant/
    └── active-session.json

learning/
├── README.md
├── progress.json
├── logs/
│   └── YYYY-MM-DD.md
└── reviews/
    └── NN-experiment.md
```

The extension and skill are source files and should be tracked by Git. `.pi/learning-assistant/` contains recoverable runtime drafts and should be ignored. The `learning/` directory contains durable user records and should be tracked.

## Architecture and Components

### Extension entry point

`index.ts` registers commands, tools, session lifecycle handlers, the status widget, and the dashboard. It creates shared services once per extension runtime and cleans up any session-scoped resources on `session_shutdown`.

The extension must only honor project-local state after project trust is active. TUI-specific behavior is guarded with `ctx.mode === "tui"`; text notifications are used as a fallback in non-TUI modes.

### Experiment scanner

`experiments.ts` scans directories matching `experiments/NN-short-name`. An experiment is valid when it contains:

- `platformio.ini`
- `wokwi.toml`
- `diagram.json`
- `src/main.cpp`
- `README.md`

The scanner extracts the numeric ID, directory name, title, and knowledge points where available. It reports incomplete experiments instead of silently excluding them.

Experiment selection follows this order:

1. Explicit argument such as `/learn-start 21` or a full directory name.
2. Current working directory if it is inside an experiment.
3. A single recently modified experiment candidate.
4. An interactive selection list.

Any inferred choice is confirmed before the learning session starts.

### State service

`state.ts` owns both durable and draft state.

Durable state is stored in `learning/progress.json`. Every write is performed as UTF-8 without BOM through a temporary file followed by an atomic rename. The state carries `schemaVersion` so future versions can migrate it.

If JSON cannot be parsed, the service must:

1. Preserve the damaged file with a timestamped backup name.
2. Notify the user clearly.
3. Refuse to overwrite it automatically.
4. Allow progress recovery or explicit reinitialization in a later operation.

The active draft is stored in `.pi/learning-assistant/active-session.json`. It is updated after meaningful events such as a note, build, quiz, or simulation response. On `session_start`, the extension offers to resume or discard an existing draft.

### Teaching skill

`.pi/skills/esp32-learning-guide/SKILL.md` instructs the agent to teach an experiment in this order:

1. Explain the practical problem solved by the concept.
2. State only the necessary prerequisites.
3. Build a small mental model using plain language.
4. Map that model to the circuit and important source lines.
5. Give a 5-to-15-minute observation or modification exercise.
6. Describe expected LED or serial behavior.
7. Point out common mistakes and debugging clues.
8. Invite focused follow-up questions.

The default explanation should be concise. Detailed theory is provided only when requested or needed to resolve confusion.

The skill must not instruct the agent to modify firmware merely to complete the learning workflow. Code changes require an explicit user request and follow the repository's normal development rules.

### Structured learning tools

The extension registers narrowly scoped tools for the agent:

- `learning_context`: read the current learning session and experiment metadata.
- `learning_record`: add a structured concept, quiz result, explanation note, or completion draft.

`learning_record` validates action-specific parameters and writes only to the active draft. Formal Markdown and progress files are not changed until `/learn-finish` receives user confirmation.

When a custom tool mutates a file, it must participate in pi's file mutation queue using the resolved absolute target path. Tool output must remain compact and must not include full build logs.

### Build service

`build.ts` executes PlatformIO as an argument array rather than concatenated shell text. `/learn-build` always runs from the selected experiment directory.

The recorded result contains:

- command start and finish timestamps
- duration
- exit code
- status: `passed`, `failed`, or `unavailable`
- a bounded diagnostic summary

Large output is truncated for the model and TUI. Full temporary output may be kept under the ignored runtime directory for the active session. A missing `pio` executable is reported as an environment problem and is not treated as a firmware build failure.

The extension may observe agent-issued `pio run` commands and attach their results when the working directory resolves to the active experiment. Unrelated shell commands are not recorded.

### Git snapshot service

At learning start, the extension records a read-only snapshot of relevant Git state for the active experiment. At finish, it calculates only changes introduced after that snapshot.

Pre-existing dirty files remain untouched and are clearly distinguished from new session changes. The extension never commits, stashes, resets, restores, or deletes files.

### Markdown generator

`markdown.ts` produces deterministic Markdown from structured state rather than asking the model to write files directly.

It updates:

- `learning/logs/YYYY-MM-DD.md`: one append-only section per completed learning session.
- `learning/reviews/NN-experiment.md`: the latest durable concept summary plus accumulated pitfalls and useful observations.
- `learning/README.md`: generated progress overview and recent activity.

Repeated completion of the same experiment creates another dated log entry while updating, not duplicating, its experiment summary.

### TUI components

A compact widget shows only the active session:

```text
ESP32 学习 | 21 PWM 呼吸灯
阶段：动手验证 | 构建：通过 | 掌握度：3/5
本次：28 分钟 | 笔记：3 | 建议：理解 PWM 占空比
```

`/learn-dashboard` opens a keyboard-driven TUI view containing:

- experiment counts by status
- current experiment
- ordered experiment list
- mastery and verification state
- recent sessions
- recommended next new experiment
- optional weak-topic reminders

The first version does not implement mouse handling, charts, or a web UI. In non-TUI modes, `/learn-dashboard` returns a concise text table.

## Commands

### `/learn-start [experiment]`

Starts or resumes a session. It selects the experiment, reads its learning context, snapshots Git state, creates the draft, names the pi session, updates the widget, and sends a skill-guided learning request to the active agent.

Starting another experiment while a draft is active requires the learner to resume, finish, or discard the existing draft.

### `/learn-status`

Displays the active session, elapsed time, build and simulation state, note count, mastery if available, and a recommendation. With no active session, it shows overall progress and the next suggested experiment.

### `/learn-build`

Runs `pio run` in the selected experiment directory, records the result, and presents a bounded success or diagnostic summary.

### `/learn-note [text]`

Adds a timestamped note. If no argument is supplied in TUI mode, it opens a multiline editor. Notes can be categorized as `insight`, `question`, `pitfall`, or `observation`; the default is `observation`.

### `/learn-quiz`

Asks the agent to generate three to five lightweight questions based on the active experiment. Questions cover purpose, API behavior, predicted output, and troubleshooting. The interaction stays in the normal conversation so the learner can explain answers naturally. The agent records a concise outcome through `learning_record`.

### `/learn-finish`

Collects notes, build status, Git delta, and quiz outcome. It asks the learner for:

- Wokwi result: `passed`, `failed`, or `not_checked`
- mastery score from 0 to 5
- an optional final reflection

The agent creates a structured completion draft. The extension renders the resulting Markdown for confirmation. Only confirmation writes durable JSON and Markdown. Cancellation leaves the active draft recoverable.

### `/learn-review [experiment]`

Provides an optional short refresher from the saved experiment summary and one or two check questions. It does not create mandatory due dates or block new learning.

### `/learn-dashboard`

Opens the dashboard or prints its text fallback.

## Data Model

The durable state has this conceptual shape:

```json
{
  "schemaVersion": 1,
  "updatedAt": "2026-08-01T10:00:00.000Z",
  "experiments": {
    "21-pwm-breathing-led": {
      "status": "learning",
      "mastery": 3,
      "lastStudiedAt": "2026-08-01T10:00:00.000Z",
      "sessionCount": 1,
      "build": "passed",
      "simulation": "passed",
      "knowledgePoints": [
        "PWM duty cycle",
        "millis non-blocking timing"
      ]
    }
  }
}
```

Allowed experiment statuses are:

- `unassessed`: discovered but not evaluated
- `learning`: at least one session is active or incomplete
- `completed`: the learner finished a session and confirmed its record

Mastery uses a 0-to-5 scale:

- 0: not started
- 1: browsed
- 2: can follow an example
- 3: can explain the principle
- 4: can implement independently
- 5: can transfer the concept and troubleshoot it

A first scan creates `unassessed` entries for all valid experiments and does not assign mastery.

## Recommendation Rules

Recommendations are deterministic and use this priority:

1. The active experiment's unresolved core concept.
2. The next incomplete experiment in repository order whose prerequisites are available.
3. An experiment lacking build or simulation verification.
4. An optional reminder for a low-mastery concept previously studied.

Review reminders are informational. They never prevent the learner from starting a new experiment, and the first version stores no spaced-repetition schedule.

## Main Data Flow

1. `session_start` loads progress, scans experiments, checks for a draft, and renders status.
2. `/learn-start` creates the draft and asks the normal agent to follow the teaching skill.
3. Notes, builds, and structured agent observations update the draft.
4. `/learn-quiz` uses the normal conversation and records only a compact result.
5. `/learn-finish` gathers deterministic evidence and agent-generated structured content.
6. The extension renders a preview and requests confirmation.
7. A confirmed result atomically updates JSON and Markdown, clears the draft, and refreshes the UI.

## Error and Cancellation Handling

- Missing experiment files: show all missing paths and refuse to start that experiment.
- Ambiguous experiment selection: open a selector instead of guessing.
- Active draft conflict: require resume, finish, or discard confirmation.
- Missing PlatformIO: mark the build `unavailable` with installation guidance.
- Build failure: preserve a short diagnostic and allow learning to continue.
- Wokwi not run: record `not_checked`; do not claim simulation success.
- Corrupt progress JSON: back it up and stop durable writes.
- Markdown write failure: keep the draft and do not partially mark progress complete.
- User cancellation: retain draft state unless the user explicitly discards it.
- Non-TUI mode: avoid custom components and provide textual output.
- Unexpected shutdown: persist the latest draft and offer recovery next session.

## Testing and Validation

### Unit tests

- Experiment ID and directory parsing.
- Experiment discovery and missing-file reporting.
- Selection by explicit ID, cwd, and modified candidate.
- Progress state creation and schema validation.
- Corrupt JSON backup behavior.
- Atomic update behavior.
- Markdown generation and same-day append behavior.
- Recommendation ordering.
- Build result classification and output truncation.
- Git snapshot delta logic with pre-existing dirty files.

### Integration tests

- Load the extension from `.pi/extensions` in a trusted test project.
- Scan the repository's existing 21 experiments.
- Start, resume, and discard a draft.
- Run build handling against a controllable fake `pio` executable for passed, failed, and unavailable cases.
- Complete a session and verify all durable files are updated consistently.
- Cancel the final preview and verify no durable file changes occur.
- Exercise text fallbacks without TUI access.

### Manual acceptance test

Use `experiments/21-pwm-breathing-led` for one end-to-end run:

1. Start the learning session.
2. Confirm the quick introduction references PWM, GPIO2, and non-blocking `millis()` timing.
3. Add a note.
4. Run the build.
5. Complete a lightweight quiz.
6. Record the Wokwi result manually.
7. Preview and confirm the final record.
8. Verify `progress.json`, the daily log, experiment summary, README dashboard, widget, and TUI dashboard.

## Acceptance Criteria

The design is complete when the implemented extension can perform the end-to-end flow above without modifying firmware, losing pre-existing Git changes, claiming an unverified simulation result, or writing durable learning records before confirmation. The resulting Markdown must be readable without pi, and `progress.json` must be sufficient to reconstruct the dashboard.