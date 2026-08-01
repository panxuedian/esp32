# Learning Roadmap and Chapter Builder Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a prerequisite-aware personalized ESP32 roadmap and a confirmation-gated AI chapter generator to the existing learning assistant.

**Architecture:** Pure TypeScript modules own roadmap derivation, recommendation, proposal validation, numbering, index rendering, and bounded file writes. Two pi tools expose roadmap context and save a recoverable proposal; a dedicated skill guides the active model. Commands orchestrate goal setting, route display, proposal generation, confirmation, file creation, and verification without giving the model arbitrary write access.

**Tech Stack:** pi Extension API, TypeScript, Node.js 24 test runner, JSON/Markdown, PlatformIO CLI, PowerShell structural checker, Wokwi project format.

---

## Task 1: Roadmap Domain and Base Curriculum

**Files:**
- Modify: `.pi/extensions/esp32-learning-assistant/types.ts`
- Create: `.pi/extensions/esp32-learning-assistant/roadmap.ts`
- Create: `.pi/extensions/esp32-learning-assistant/tests/roadmap.test.ts`
- Create: `.pi/learning/base-roadmap.json`

- [ ] Write failing tests for parsing a unique acyclic roadmap, deriving `completed`, `learning`, `available`, `locked`, and `planned`, and rejecting duplicate IDs, missing prerequisites, and cycles.
- [ ] Run `npm test --prefix .pi/extensions/esp32-learning-assistant` and confirm failures are caused by the missing module.
- [ ] Add `RoadmapPhase`, `RoadmapNode`, `LearningRoadmap`, `RoadmapNodeState`, and `RoadmapViewNode` types. Implement `validateRoadmap`, `mergeRoadmap`, `deriveRoadmap`, and `loadBaseRoadmap` using stable node IDs and mastery threshold 2.
- [ ] Add a versioned base graph for experiments 01–21 grouped into foundations, IO/timing, interrupts, concurrency, reliability/power, and applications. The experiment 21 node may remain planned when its directory is absent.
- [ ] Run all tests and commit with `Add prerequisite-aware learning roadmap`.

## Task 2: Learner Profile and Route Recommendation

**Files:**
- Create: `.pi/extensions/esp32-learning-assistant/profile.ts`
- Create: `.pi/extensions/esp32-learning-assistant/tests/profile.test.ts`
- Modify: `.pi/extensions/esp32-learning-assistant/recommend.ts`
- Modify: `.pi/extensions/esp32-learning-assistant/tests/recommend.test.ts`
- Create: `learning/profile.json`
- Create: `learning/roadmap.json`

- [ ] Write failing tests for bilingual goal-to-tag extraction, normalization, atomic profile/roadmap persistence, corrupt backup behavior, prerequisite-safe recommendation, goal scoring among available peers, prerequisite bridging, and planned-node creation recommendations.
- [ ] Verify RED.
- [ ] Implement schema-version-1 profile state and deterministic keyword tags for foundations, GPIO, timing, interrupts, FreeRTOS, internals, low power, networking, sensors, and applications.
- [ ] Replace the numeric-only recommendation with `recommendRoadmapNext`, preserving active-session priority and adding `create` plus `prerequisite` recommendation kinds. Ties use phase order, roadmap order, and ID.
- [ ] Initialize durable profile and roadmap files without changing existing progress records.
- [ ] Run tests and commit with `Add personalized roadmap recommendations`.

## Task 3: Chapter Draft and Validation

**Files:**
- Create: `.pi/extensions/esp32-learning-assistant/chapter-draft.ts`
- Create: `.pi/extensions/esp32-learning-assistant/chapter-validator.ts`
- Create: `.pi/extensions/esp32-learning-assistant/tests/chapter-draft.test.ts`
- Create: `.pi/extensions/esp32-learning-assistant/tests/chapter-validator.test.ts`

- [ ] Write failing tests for draft save/load/delete, invalid schema, slug validation, nonblank bounded metadata, prerequisite existence, cycle rejection, duplicate slug/topic, invalid diagram JSON, missing serial wiring, missing `Serial.begin`, missing observable action, invalid Wokwi paths, README required sections, absolute paths, BOM, size limits, and source/diagram pin mismatch.
- [ ] Verify RED.
- [ ] Define `ChapterProposal`, `ChapterFiles`, and `ChapterValidationResult`. Implement atomic recoverable draft persistence at `.pi/learning-assistant/chapter-draft.json`.
- [ ] Implement pure metadata/file/repository validation returning all errors rather than stopping at the first error.
- [ ] Run tests and commit with `Validate generated learning chapters`.

## Task 4: Safe Chapter Writer and Index Updates

**Files:**
- Create: `.pi/extensions/esp32-learning-assistant/chapter-writer.ts`
- Create: `.pi/extensions/esp32-learning-assistant/tests/chapter-writer.test.ts`

- [ ] Write failing temporary-repository tests for next two-digit ID, exact five-file creation, placeholder substitution, UTF-8 without BOM, root table insertion, experiments list insertion, AI roadmap node insertion, duplicate/idempotent refusal, stale hash refusal, destination overwrite refusal, and preservation of unrelated dirty files.
- [ ] Verify RED.
- [ ] Implement `nextExperimentId`, `captureChapterBase`, `prepareChapterWrite`, and `applyChapterProposal`. Resolve every target below the repository root, use temporary writes and file mutation queues through an injected writer, and never invoke Git mutation commands.
- [ ] On pre-completion write failure, remove only the newly created directory bearing the proposal marker; after all files and indexes exist, leave build failures for diagnosis.
- [ ] Run tests and commit with `Create learning chapters safely`.

## Task 5: Builder Skill and Structured Tools

**Files:**
- Create: `.pi/skills/esp32-chapter-builder/SKILL.md`
- Modify: `.pi/extensions/esp32-learning-assistant/tools.ts`
- Modify: `.pi/extensions/esp32-learning-assistant/index.ts`
- Create: `.pi/extensions/esp32-learning-assistant/tests/chapter-record.test.ts`

- [ ] Write failing tests for converting structured tool parameters into a proposal and refusing a second draft.
- [ ] Verify RED.
- [ ] Add `roadmap_context` returning bounded goal, derived nodes, recommendation, experiments, and proposal metadata.
- [ ] Add `chapter_record` with a strict TypeBox schema. It validates and writes only the recoverable proposal, never formal files.
- [ ] Write the builder skill requiring one concept, observable behavior, exact five file contents, `NN` placeholder, roadmap context first, and no build/simulation claims.
- [ ] Wire roadmap/profile/proposal state into the runtime and reload lifecycle.
- [ ] Run unit tests plus pi extension load smoke test, then commit with `Add AI chapter proposal tools`.

## Task 6: Roadmap and Creation Commands

**Files:**
- Modify: `.pi/extensions/esp32-learning-assistant/commands.ts`
- Modify: `.pi/extensions/esp32-learning-assistant/index.ts`
- Create: `.pi/extensions/esp32-learning-assistant/roadmap-commands.ts`
- Create: `.pi/extensions/esp32-learning-assistant/tests/roadmap-commands.test.ts`

- [ ] Write failing pure-command helper tests for goal preview, next recommendation text, active-session creation block, draft conflict, apply preview, and structure/build result separation.
- [ ] Verify RED.
- [ ] Register `/learn-goal`, `/learn-roadmap`, `/learn-next`, `/learn-create`, `/learn-create-apply`, and `/learn-create-cancel`.
- [ ] `/learn-create` sends the active agent to the builder skill and performs no formal mutation. `/learn-create-apply` revalidates hashes and proposal, confirms, writes, refreshes experiments/roadmap/progress, runs the PowerShell checker when available, runs `pio run`, and reports results separately. Wokwi starts as not checked.
- [ ] Refuse generation/application while a normal learning session is active.
- [ ] Run tests and command smoke checks, then commit with `Add roadmap and chapter creation commands`.

## Task 7: Roadmap Dashboard Integration

**Files:**
- Create: `.pi/extensions/esp32-learning-assistant/roadmap-ui.ts`
- Modify: `.pi/extensions/esp32-learning-assistant/dashboard.ts`
- Modify: `.pi/extensions/esp32-learning-assistant/dashboard-ui.ts`
- Modify: `.pi/extensions/esp32-learning-assistant/status.ts`
- Modify: `.pi/extensions/esp32-learning-assistant/tests/dashboard.test.ts`

- [ ] Write failing tests for route counts, goal display, states, unmet prerequisites, create recommendation, and pending-proposal indicator.
- [ ] Verify RED.
- [ ] Add roadmap summary to status/widget and a keyboard-driven roadmap TUI with text fallback. Keep the existing experiment table and learning history.
- [ ] Run tests and pi load smoke test, then commit with `Show personalized learning roadmap`.

## Task 8: Documentation and End-to-End Verification

**Files:**
- Modify: `README.md`
- Modify: `.pi/extensions/esp32-learning-assistant/README.md`
- Modify: `.pi/extensions/esp32-learning-assistant/package.json`
- Modify: `.pi/extensions/esp32-learning-assistant/tests/repository.test.ts`

- [ ] Document the goal, roadmap, next, create, apply, and cancel workflow and the proposal safety boundary.
- [ ] Extend repository tests to verify base roadmap mappings, profile/roadmap schemas, builder skill frontmatter, and dynamic experiment 21 compatibility with LF/CRLF.
- [ ] Run:

```bash
npm test --prefix .pi/extensions/esp32-learning-assistant
npm run test:coverage --prefix .pi/extensions/esp32-learning-assistant
git diff --check
```

- [ ] Run `pio run` in the latest experiment present in the isolated worktree.
- [ ] Load the extension through pi, execute `/learn-status` and `/learn-roadmap` text fallbacks, and verify all commands are registered.
- [ ] Confirm no `.pio`, runtime draft, cache, or compile database is tracked; confirm all new text has no UTF-8 BOM.
- [ ] Commit with `Document roadmap chapter builder`.
