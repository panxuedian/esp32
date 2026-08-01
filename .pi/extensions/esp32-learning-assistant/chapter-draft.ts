import { readFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { atomicWriteText } from "./state.ts";
import type { ChapterProposal } from "./types.ts";

const pathFor = (root: string) => join(root, ".pi", "learning-assistant", "chapter-draft.json");

export async function loadChapterDraft(root: string): Promise<ChapterProposal | null> {
  try {
    const value = JSON.parse(await readFile(pathFor(root), "utf8")) as ChapterProposal;
    if (value.schemaVersion !== 1) throw new Error("Unsupported chapter draft schema");
    return value;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

export async function saveChapterDraft(root: string, proposal: ChapterProposal): Promise<void> {
  await atomicWriteText(pathFor(root), `${JSON.stringify(proposal, null, 2)}\n`);
}

export async function deleteChapterDraft(root: string): Promise<void> {
  await rm(pathFor(root), { force: true });
}
