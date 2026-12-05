import chaptersData from "./chapters.json";

export interface WarmupItem {
  id: string;
  tex: string;
  answer: string;
  options: string[];
  why: string;
}

export interface ChapterEntry {
  id: string;
  kind: "chapter";
  title: string;
  intro: string;
  tools: string[];
  puzzles: string[];
  warmups: WarmupItem[];
}

export interface MixedEntry {
  id: string;
  kind: "mixed";
  title: string;
  intro: string;
  puzzles: string[];
}

export type MapEntry = ChapterEntry | MixedEntry;

interface ChaptersFile {
  version: string;
  question: string;
  chapters: MapEntry[];
}

const data = chaptersData as ChaptersFile;

export const CHAPTERS_VERSION: string = data.version;
export const WARMUP_QUESTION: string = data.question;
export const MAP_ENTRIES: readonly MapEntry[] = data.chapters;

const chapterById = new Map<string, ChapterEntry>(
  MAP_ENTRIES.filter((entry): entry is ChapterEntry => entry.kind === "chapter").map((ch) => [
    ch.id,
    ch,
  ]),
);

const mixedById = new Map<string, MixedEntry>(
  MAP_ENTRIES.filter((entry): entry is MixedEntry => entry.kind === "mixed").map((m) => [
    m.id,
    m,
  ]),
);

export function getChapter(id: string): ChapterEntry | undefined {
  return chapterById.get(id);
}

export function getMixed(id: string): MixedEntry | undefined {
  return mixedById.get(id);
}
