import type { ChapterProposal } from "./types.ts";

const unique = (values: string[], lowercase = false) => [...new Set(values.map((value) => lowercase ? value.trim().toLowerCase() : value.trim()).filter(Boolean))];

export function prepareChapterRecord(existing: ChapterProposal | null, proposal: ChapterProposal): ChapterProposal {
  if (existing) throw new Error("A chapter draft already exists");
  return {
    ...proposal,
    title: proposal.title.trim(),
    slug: proposal.slug.trim().toLowerCase(),
    objective: proposal.objective.trim(),
    rationale: proposal.rationale.trim(),
    prerequisites: unique(proposal.prerequisites),
    concepts: unique(proposal.concepts),
    tags: unique(proposal.tags, true),
    observableBehavior: proposal.observableBehavior.trim(),
    exercise: proposal.exercise.trim(),
    pitfalls: unique(proposal.pitfalls),
  };
}
