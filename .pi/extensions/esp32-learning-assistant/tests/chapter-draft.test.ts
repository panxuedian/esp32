import assert from "node:assert/strict";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { deleteChapterDraft, loadChapterDraft, saveChapterDraft } from "../chapter-draft.ts";
import { chapterProposal as proposal } from "./chapter-fixture.ts";

test("persists and deletes a recoverable chapter proposal", async () => {
  const root = await mkdtemp(join(tmpdir(), "chapter-draft-"));
  assert.equal(await loadChapterDraft(root), null);
  await saveChapterDraft(root, proposal);
  assert.deepEqual(await loadChapterDraft(root), proposal);
  await deleteChapterDraft(root);
  assert.equal(await loadChapterDraft(root), null);
});
