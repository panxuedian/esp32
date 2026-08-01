---
name: esp32-chapter-builder
description: Designs one new prerequisite-aware ESP32 Wokwi learning experiment and records a structured proposal. Use when /learn-create asks for a missing or custom learning chapter.
---

# ESP32 Chapter Builder

Create exactly one focused experiment proposal. Do not write formal repository files directly.

1. Call `roadmap_context` before designing anything.
2. Resolve the requested roadmap node or free-form topic and avoid duplicating existing experiments.
3. Choose one dominant concept with a measurable objective and explicit prerequisites.
4. Design observable LED or serial behavior and one 5–15 minute learner exercise.
5. Generate exactly these contents: `platformio.ini`, `wokwi.toml`, `diagram.json`, `src/main.cpp`, and `README.md`.
6. Use `NN` in experiment headings where a number is needed; the extension assigns the final numeric ID.
7. Use Arduino ESP32 style: 2-space indentation, same-line braces, uppercase pin constants, and concise serial logs.
8. Keep source pins consistent with `diagram.json` and retain serial monitor RX/TX wiring.
9. README must include 学习目标、电路、预期现象、动手实践、常见问题, plus a short mental model.
10. Keep the experiment small and do not add libraries unless the concept requires them.
11. Call `chapter_record` once with the final proposal.
12. Never claim PlatformIO build or Wokwi success. Those require later extension verification.
13. After recording, tell the learner to run `/learn-create-apply`.
