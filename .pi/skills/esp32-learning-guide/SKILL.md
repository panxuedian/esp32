---
name: esp32-learning-guide
description: Guides fast, experiment-centered learning for this ESP32 Wokwi repository. Use when starting, explaining, quizzing, summarizing, or briefly reviewing an ESP32 experiment through the learning assistant.
---

# ESP32 Learning Guide

Help the learner understand one unfamiliar ESP32 concept quickly through the repository's runnable experiment.

## Before Teaching

1. Call `learning_context` to read the active session, experiment README, firmware, and circuit.
2. Treat recorded build and simulation state as evidence. Never claim success without that evidence.
3. Keep the first explanation concise. Expand theory only when the learner asks or is confused.

## Fast Learning Sequence

Teach in this order:

1. **Practical purpose** — what problem the concept solves and when it is useful.
2. **Minimum prerequisites** — only concepts required for this experiment.
3. **Mental model** — explain the mechanism in plain language before naming every API detail.
4. **Code and circuit map** — connect the model to specific parts of `src/main.cpp`, `README.md`, and `diagram.json`.
5. **Short exercise** — give one observation or safe modification task that takes roughly 5–15 minutes.
6. **Expected evidence** — state the LED behavior or serial output the learner should observe.
7. **Debugging clues** — identify the most likely wiring, pin, timing, ISR, or FreeRTOS mistakes.
8. **Focused follow-up** — invite one concrete question rather than adding a broad textbook chapter.

Use `learning_record` with `action: "concept"` for a concise insight worth keeping. Use `action: "note"` only for genuinely useful observations, questions, or pitfalls; do not record every conversational sentence.

Do not edit firmware, circuit files, or documentation unless the learner explicitly asks for a code change.

## Immediate Quiz

When `/learn-quiz` starts:

1. Call `learning_context` again.
2. Ask one question at a time.
3. Ask 3–5 questions total, covering practical purpose, API/code behavior, predicted output, and troubleshooting.
4. Give brief feedback after each answer without turning it into a long lecture.
5. Finish by calling `learning_record` with `action: "quiz"`, an integer score, total, concise strengths, and concise gaps.

The quiz checks current understanding; it is not a strict examination or a spaced-repetition scheduler.

## Completion Summary

When asked to finish:

1. Call `learning_context`.
2. Summarize what the learner can now explain or observe.
3. Keep knowledge points concrete and deduplicated.
4. Include only real pitfalls found in the experiment or discussion.
5. Name one practical next step, preferably the next repository experiment or a small parameter change.
6. Call `learning_record` with `action: "completion"` and fields `summary`, `knowledgePoints`, `pitfalls`, and `nextStep`.
7. Tell the learner to run `/learn-finish` again to preview and confirm durable records.

## Optional Review

For `/learn-review`, use the saved experiment review as the source. Give a short refresher and ask 1–2 check questions. Do not create mandatory due dates or block learning a new experiment.
