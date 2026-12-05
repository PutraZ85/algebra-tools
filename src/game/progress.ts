import type { ChapterEntry, MapEntry } from "../content/chapters";

export const PROGRESS_STORAGE_KEY = "algebra-tools-progress-v1";

export type StarRating = 1 | 2 | 3;

export interface Progress {
  warmupsDone: string[];
  bestStars: Record<string, StarRating>;
  unlockAll: boolean;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function emptyProgress(): Progress {
  return {
    warmupsDone: [],
    bestStars: {},
    unlockAll: false,
  };
}

function getDefaultStorage(): StorageLike | null {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

function isStarRating(v: unknown): v is StarRating {
  return v === 1 || v === 2 || v === 3;
}

function sanitizeStringList(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of v) {
    if (typeof item === "string" && !seen.has(item)) {
      seen.add(item);
      out.push(item);
    }
  }
  return out;
}

function sanitizeStars(v: unknown): Record<string, StarRating> {
  if (typeof v !== "object" || v === null || Array.isArray(v)) return {};
  const out: Record<string, StarRating> = {};
  for (const [key, val] of Object.entries(v)) {
    if (isStarRating(val)) {
      out[key] = val;
    }
  }
  return out;
}

export function loadProgress(storage?: StorageLike | null): Progress {
  const store = storage === undefined ? getDefaultStorage() : storage;
  if (!store) return emptyProgress();

  try {
    const raw = store.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return emptyProgress();
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      return emptyProgress();
    }
    const obj = parsed as Record<string, unknown>;
    return {
      warmupsDone: sanitizeStringList(obj.warmupsDone),
      bestStars: sanitizeStars(obj.bestStars),
      unlockAll: obj.unlockAll === true,
    };
  } catch {
    return emptyProgress();
  }
}

export function saveProgress(progress: Progress, storage?: StorageLike | null): void {
  const store = storage === undefined ? getDefaultStorage() : storage;
  if (!store) return;

  try {
    store.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage write errors (quota, private browsing, etc.)
  }
}

export function isWarmupDone(chapterId: string, progress: Progress): boolean {
  return progress.warmupsDone.includes(chapterId);
}

export function isPuzzlesUnlocked(chapter: ChapterEntry, progress: Progress): boolean {
  return progress.unlockAll || isWarmupDone(chapter.id, progress);
}

export function isEntryComplete(entry: MapEntry, progress: Progress): boolean {
  const allPuzzlesDone = entry.puzzles.every(
    (puzzleId) => progress.bestStars[puzzleId] !== undefined,
  );
  if (entry.kind === "mixed") {
    return allPuzzlesDone;
  }
  return isWarmupDone(entry.id, progress) && allPuzzlesDone;
}

export function isEntryUnlocked(
  entries: readonly MapEntry[],
  index: number,
  progress: Progress,
): boolean {
  if (index < 0 || index >= entries.length) return false;
  if (index === 0 || progress.unlockAll) return true;
  return isEntryComplete(entries[index - 1], progress);
}

export function entryEarnedStars(entry: MapEntry, progress: Progress): number {
  return entry.puzzles.reduce((sum, id) => sum + (progress.bestStars[id] ?? 0), 0);
}

export function entryMaxStars(entry: MapEntry): number {
  return entry.puzzles.length * 3;
}

export function markWarmupDone(progress: Progress, chapterId: string): Progress {
  if (progress.warmupsDone.includes(chapterId)) {
    return {
      ...progress,
      warmupsDone: [...progress.warmupsDone],
      bestStars: { ...progress.bestStars },
    };
  }
  return {
    ...progress,
    warmupsDone: [...progress.warmupsDone, chapterId],
    bestStars: { ...progress.bestStars },
  };
}

export function recordStars(
  progress: Progress,
  puzzleId: string,
  stars: StarRating,
): Progress {
  const existing = progress.bestStars[puzzleId];
  const best: StarRating = existing && existing > stars ? existing : stars;
  return {
    ...progress,
    warmupsDone: [...progress.warmupsDone],
    bestStars: { ...progress.bestStars, [puzzleId]: best },
  };
}

export function setUnlockAll(progress: Progress, unlockAll: boolean): Progress {
  return {
    ...progress,
    warmupsDone: [...progress.warmupsDone],
    bestStars: { ...progress.bestStars },
    unlockAll,
  };
}
