# Learning Roadmap and Chapter Builder Design

## Summary

Extend the project-local `esp32-learning-assistant` from an experiment recorder into an active curriculum system. The extension will maintain a prerequisite-aware ESP32 learning roadmap, recommend the next unlocked chapter according to the learner's goals and progress, and let the active pi model propose new experiment chapters when the roadmap contains a knowledge gap.

Chapter generation uses a staged workflow:

1. The learner requests a topic or accepts a roadmap gap.
2. The model uses a dedicated skill and structured context to create a proposal.
3. The proposal is stored only as a recoverable draft.
4. The extension validates and previews the proposal.
5. The learner explicitly confirms.
6. The extension assigns the next experiment number, writes the bounded file set, updates indexes and roadmap, and runs structural/build verification.

The model proposes educational content; deterministic extension code owns route state, validation, file mutations, numbering, index updates, and verification evidence.

## Goals

1. Represent the existing ESP32 experiments as a prerequisite-aware curriculum instead of relying on numeric order.
2. Capture a learner goal and use it to prioritize unlocked chapters.
3. Recommend the next existing experiment based on prerequisites, goal relevance, progress, and verification state.
4. Detect when a desired knowledge node has no experiment implementation.
5. Generate a concise, observable, single-concept experiment proposal through the active model.
6. Require learner confirmation before creating files.
7. Create exactly one experiment directory per approved proposal.
8. Keep firmware pins, Wokwi wiring, PlatformIO environment, documentation, and indexes consistent.
9. Run structural validation and `pio run` after creation, recording each result separately.
10. Preserve all pre-existing dirty worktree content and never make Git commits automatically.

## Non-goals

- Generating an entire course in one model call.
- Automatically merging, committing, staging, resetting, stashing, or cleaning Git state.
- Automatically controlling Wokwi or claiming simulator success.
- Replacing the existing experiment learning, quiz, note, completion, or dashboard workflows.
- Implementing mandatory spaced repetition.
- Letting the model select a final numeric experiment ID or write arbitrary repository paths.
- Creating multiple experiment folders from one command.

## Chosen Architecture

### Hybrid curriculum and staged generation

A static-only curriculum is predictable but cannot fill gaps. A model-owned curriculum is flexible but can drift, duplicate topics, and overwrite files. The chosen hybrid keeps a versioned base roadmap and deterministic unlock/recommendation rules, while the model may propose personalized nodes and experiment content through strict schemas.

The extension owns:

- roadmap and profile state
- prerequisite evaluation
- recommendation scoring
- proposal persistence
- proposal validation
- next-number assignment
- file and index mutation
- structural and build verification
- dashboard rendering

The `esp32-chapter-builder` skill owns:

- choosing one dominant concept
- defining a measurable learning objective
- connecting prerequisites to the new concept
- designing observable LED or serial behavior
- generating the five allowed experiment files
- explaining expected behavior, exercises, and pitfalls

## Repository Layout

```text
.pi/
├── extensions/
│   └── esp32-learning-assistant/
│       ├── roadmap.ts
│       ├── profile.ts
│       ├── chapter-draft.ts
│       ├── chapter-validator.ts
│       ├── chapter-writer.ts
│       ├── roadmap-ui.ts
│       └── tests/
├── learning/
│   └── base-roadmap.json
├── skills/
│   └── esp32-chapter-builder/
│       └── SKILL.md
└── learning-assistant/
    └── chapter-draft.json

learning/
├── profile.json
├── roadmap.json
├── progress.json
├── logs/
└── reviews/
```

`.pi/learning/base-roadmap.json` and the builder skill are tracked source resources. `learning/profile.json` and `learning/roadmap.json` are durable, human-readable learner data. `.pi/learning-assistant/chapter-draft.json` is recoverable runtime state and remains ignored.

## Roadmap Model

### Base roadmap

The base roadmap uses stable conceptual node IDs independent of numeric experiment directories. Each node has this shape:

```json
{
  "id": "freertos-queue",
  "title": "FreeRTOS 队列",
  "phase": "concurrency",
  "prerequisites": ["freertos-tasks"],
  "concepts": ["任务通信", "生产者消费者"],
  "tags": ["freertos", "concurrency"],
  "experimentKey": "11-freertos-queue",
  "source": "core"
}
```

Allowed phases are:

- `foundations`
- `io-and-timing`
- `interrupts`
- `concurrency`
- `reliability-and-power`
- `applications`

Allowed node sources are `core` and `ai`. Core nodes come from the tracked base roadmap. AI nodes are accepted proposals saved into the learner roadmap after confirmation.

The base graph covers committed experiments 01 through 20 and includes the known experiment 21 mapping when present. Missing experiment directories do not invalidate the roadmap; such nodes are displayed as planned/unimplemented.

### Learner profile

`learning/profile.json` uses schema version 1:

```json
{
  "schemaVersion": 1,
  "goal": "掌握 ESP32 底层、FreeRTOS 和低功耗设计",
  "focusTags": ["freertos", "low-power", "internals"],
  "updatedAt": "2026-08-01T12:00:00.000Z"
}
```

The free-form goal is written by the learner. Focus tags may be suggested by the model but are confirmed with the profile update. Empty goals fall back to a broad foundations route.

### Personalized roadmap

`learning/roadmap.json` contains schema version, base roadmap version, profile goal, and nodes. Loading merges new core nodes by stable ID without deleting accepted AI nodes or learner state.

A node is:

- `completed` when its mapped experiment progress is completed
- `learning` when it is the active experiment
- `available` when every prerequisite is completed with mastery at least 2
- `locked` when any prerequisite is unmet
- `planned` when unlocked but it has no existing valid experiment directory

The node state is derived rather than duplicated in JSON.

## Recommendation Algorithm

Recommendations use deterministic priority:

1. Continue the active learning session.
2. Continue an available partially learned chapter.
3. Select an available existing chapter whose tags best match the learner profile.
4. Select an available core prerequisite needed by a high-relevance locked chapter.
5. Suggest creating an experiment for the highest-relevance available planned node.
6. Suggest verification for a completed chapter missing build or simulation evidence.
7. Offer an optional low-mastery review.
8. Report route completion.

Goal relevance is a simple score based on overlapping normalized tags. It never bypasses prerequisites. Ties are resolved by phase order, then base roadmap order, then node ID so recommendations remain repeatable and testable.

## Commands

### `/learn-goal [text]`

With an argument, preview the goal and derived focus tags, then ask for confirmation. Without an argument in TUI mode, open a multiline editor. Save only after confirmation and refresh roadmap recommendations.

The first version derives tags deterministically from a small bilingual keyword map. The active model may suggest additional tags through the roadmap context, but unsupported arbitrary tags are retained only as normalized lowercase labels.

### `/learn-roadmap`

Open a TUI roadmap view with:

- phases and completion counts
- current goal
- completed, available, locked, and planned nodes
- unmet prerequisites
- next recommendation
- pending chapter proposal

Non-TUI mode prints a bounded text view.

### `/learn-next`

Display the deterministic recommendation. If it references an existing experiment, offer or instruct `/learn-start <id>`. If it references a planned node, offer or instruct `/learn-create <node-id>`.

### `/learn-create [topic-or-node]`

Refuse when a normal learning session is active or another chapter draft exists. Resolve a roadmap node first; otherwise treat the argument as a free-form topic. Send the active model a request to load `esp32-chapter-builder`, call `roadmap_context`, and submit one structured proposal through `chapter_record`.

This command does not create experiment files.

### `/learn-create-apply`

Require an existing proposal. Re-scan experiments and repository index hashes. Validate the proposal. Assign the next sequential two-digit number at apply time. Render a preview including objective, prerequisites, circuit, expected evidence, exercise, exact destination, and files to be modified. Ask for explicit confirmation.

After confirmation:

1. write exactly one experiment directory
2. update root `README.md`
3. update `experiments/README.md`
4. add or update the accepted AI roadmap node
5. update durable roadmap data
6. re-scan experiments
7. run the structural checker when available
8. run `pio run` from the new directory
9. report structure and build evidence separately
10. clear the proposal only after file creation completes

Build failure preserves generated source for inspection and does not mark simulation as passed.

### `/learn-create-cancel`

Delete only the recoverable chapter proposal after confirmation. It never deletes an already created experiment.

## Structured Tools

### `roadmap_context`

Returns bounded structured context:

- learner goal and focus tags
- roadmap phases and node states
- next recommendation
- existing experiment keys, titles, and knowledge points
- active proposal metadata if present
- repository conventions and allowed files

It does not return unrelated repository files.

### `chapter_record`

Accepts one proposal with:

```ts
interface ChapterProposal {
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
  files: {
    platformioIni: string;
    wokwiToml: string;
    diagramJson: string;
    mainCpp: string;
    readme: string;
  };
}
```

The tool validates the schema and saves only `.pi/learning-assistant/chapter-draft.json`. It never assigns a numeric ID, updates indexes, creates experiment files, runs Git commands, or claims successful verification.

## Builder Skill

`.pi/skills/esp32-chapter-builder/SKILL.md` requires the model to:

1. call `roadmap_context` before proposing
2. select exactly one dominant concept
3. avoid duplicating existing knowledge unless the chapter explicitly deepens it
4. state prerequisites and route placement
5. design observable LED or serial behavior
6. keep firmware small and use repository style
7. keep code pins consistent with `diagram.json`
8. include serial monitor wiring
9. generate exactly the five allowed file contents
10. use an `NN` placeholder rather than a final numeric ID
11. include README sections for objective, mental model, circuit, expected output, exercise, and pitfalls
12. call `chapter_record` once with the final proposal
13. never claim build or Wokwi success

## Proposal Validation

Validation happens both when recording a proposal and immediately before applying it.

### Metadata validation

- title, objective, rationale, observable behavior, and exercise are nonblank and bounded
- slug matches `^[a-z0-9]+(?:-[a-z0-9]+)*$`
- phase is allowed
- concepts and tags are nonempty, normalized, and deduplicated
- every prerequisite references an existing roadmap node
- route placement does not create a prerequisite cycle
- the proposal does not duplicate an existing experiment slug

### File validation

- exactly five content fields are present
- all content is valid UTF-8 text without BOM
- `platformio.ini` defines one ESP32 Arduino environment
- `wokwi.toml` firmware and ELF paths match that environment
- `diagramJson` parses as JSON
- the diagram retains serial monitor RX/TX wiring
- `mainCpp` initializes Serial
- source contains at least one observable serial or GPIO action
- pin constants in source match numeric ESP32 pin references in the diagram when applicable
- README contains objective, circuit, expected behavior, exercise, and pitfalls
- no generated content contains absolute local paths
- output remains under configured size limits

### Repository validation

- no active learning session exists
- no other proposal is being applied
- destination directory does not exist
- next ID remains within two digits
- proposal base hashes for root README, experiments README, and roadmap still match; otherwise application stops and asks for regeneration

## File Mutation Strategy

The model never receives a general file-writing tool for chapter creation. `chapter-writer.ts` writes only resolved paths below the newly assigned experiment directory and the three approved index/roadmap files.

Before mutation, the extension prepares all final content in memory and writes temporary files. It creates the destination directory only after proposal validation. Index updates use deterministic insertion and refuse duplicate entries.

If writing fails before the destination is complete, the extension removes only temporary files and the newly created destination that matches the current proposal marker. It never removes pre-existing paths. Build or structural validation failure after a complete write keeps the chapter for diagnosis.

All target writes participate in pi's file mutation queue using resolved absolute paths. No Git mutation command is used.

## Index Updates

Root `README.md` receives one experiment table row with directory link, title, and concepts. `experiments/README.md` receives one list item. Insertions are based on the highest existing numeric experiment and are idempotent.

The writer refuses to update an index when:

- the target experiment key is already present
- the expected list/table anchor is missing
- the file changed from its proposal base hash

This prevents silently corrupting manually edited documentation.

## Verification

### Structural check

When `scripts/check-experiment.ps1` exists and PowerShell is available, run it from the repository root. Otherwise run the extension's internal validator and report the script as unavailable.

### Build check

Run exactly:

```text
pio run
```

with the new experiment directory as `cwd` and a bounded timeout. Store full output in the ignored runtime directory and return a bounded tail summary.

### Simulation check

Wokwi remains manual. The new roadmap node and experiment progress start with simulation `not_checked`.

## Dashboard Integration

The existing dashboard gains route summary data:

- current goal
- completed route nodes / total
- available node count
- planned node count
- next chapter and rationale
- unmet prerequisites for selected locked nodes
- pending proposal indicator

The experiment progress table remains available. Route status is added without replacing historical logs or review data.

## Error Handling

- Active learning session: refuse chapter generation and direct the learner to finish or discard it.
- Existing chapter draft: show, apply, or cancel it rather than overwrite it.
- Invalid model proposal: preserve a diagnostic draft response only in the session; do not create a proposal file.
- Stale repository hashes: stop before writing and request proposal regeneration.
- Invalid wiring or configuration: list every validation error.
- Missing PowerShell checker: continue with internal validation and mark script unavailable.
- Missing PlatformIO: mark build unavailable, keep the generated chapter.
- Build failure: keep files, report bounded diagnostics, do not mark success.
- Roadmap parse failure: preserve a timestamped corrupt backup and refuse durable overwrite.
- Unsupported roadmap/profile schema: refuse mutation and provide a migration error.
- Cancellation: keep repository unchanged and retain or explicitly discard the proposal according to the command.

## Testing Strategy

### Roadmap tests

- base roadmap parses and has unique acyclic IDs
- existing experiment mappings are unique
- completion/mastery derives node state correctly
- prerequisites lock and unlock nodes
- goal tags reorder only otherwise available peers
- recommendation never bypasses prerequisites
- planned nodes produce create recommendations
- accepted AI nodes survive base roadmap merges

### Profile tests

- empty profile defaults to foundations
- bilingual keywords map to stable focus tags
- normalization and deduplication are deterministic
- atomic persistence and corrupt backup behavior match progress state behavior

### Proposal tests

- schema validation rejects missing and blank fields
- slug and phase validation
- prerequisite existence and cycle detection
- duplicate concept/slug detection
- JSON and INI/TOML validation
- source/diagram pin consistency
- README section requirements
- absolute path and size rejection
- draft save/load/delete recovery

### Writer tests

- next sequential ID selection
- exact five-file output
- no overwrite of an existing destination
- deterministic, idempotent index insertion
- stale hash rejection
- AI roadmap node insertion
- UTF-8 without BOM
- rollback only for newly created incomplete output
- preservation of unrelated dirty files

### Command and integration tests

- active session blocks creation
- `/learn-create` only queues model proposal work
- proposal recording makes no formal repository changes
- apply cancellation makes no changes
- confirmation writes one chapter
- structure and build outcomes are reported separately
- dashboard and text fallbacks display route state
- a real fixture chapter passes internal validation
- extension loads in pi after `/reload`

## Acceptance Criteria

The feature is accepted when a learner can set a goal, view a prerequisite-aware roadmap, receive a deterministic next recommendation, request one missing chapter, inspect a model-generated proposal without repository mutation, explicitly confirm it, and have the extension create exactly one structurally valid experiment plus index and roadmap updates. The extension must run structural/build verification without claiming Wokwi success, preserve unrelated dirty files, and leave all existing learning and review commands functional.
