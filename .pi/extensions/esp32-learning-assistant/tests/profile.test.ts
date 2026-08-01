import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { createProfile, extractFocusTags, loadProfile, saveProfile } from "../profile.ts";

 test("extracts deterministic bilingual focus tags", () => {
  assert.deepEqual(extractFocusTags("学习 FreeRTOS、底层和低功耗 power"), ["freertos", "internals", "low-power"]);
  assert.deepEqual(extractFocusTags(""), ["foundations"]);
});

test("saves and loads profile", async () => {
  const root = await mkdtemp(join(tmpdir(), "profile-"));
  const profile = createProfile("学习中断", "2026-08-01T00:00:00Z");
  await saveProfile(root, profile);
  assert.deepEqual(await loadProfile(root), profile);
});

test("backs up corrupt profile", async () => {
  const root = await mkdtemp(join(tmpdir(), "profile-corrupt-"));
  await mkdir(join(root, "learning"), { recursive: true });
  await writeFile(join(root, "learning", "profile.json"), "{bad", "utf8");
  await assert.rejects(() => loadProfile(root), /corrupt/);
});
