import assert from "node:assert/strict";
import test from "node:test";
import { prepareChapterRecord } from "../chapter-record.ts";
import { chapterProposal } from "./chapter-fixture.ts";

test("normalizes proposal arrays and refuses replacing a draft", () => {
  const normalized = prepareChapterRecord(null, { ...chapterProposal, tags: ["FreeRTOS", "freertos"], concepts: [" 优先级 ", "优先级"] });
  assert.deepEqual(normalized.tags, ["freertos"]);
  assert.deepEqual(normalized.concepts, ["优先级"]);
  assert.throws(() => prepareChapterRecord(chapterProposal, chapterProposal), /already exists/);
});
