import { describe, expect, it } from "vitest";
import { MAP_ENTRIES, type ChapterEntry } from "../content/chapters";
import {
  PROGRESS_STORAGE_KEY,
  chapterEarnedStars,
  chapterMaxStars,
  emptyProgress,
  isEntryComplete,
  isEntryUnlocked,
  isPuzzlesUnlocked,
  loadProgress,
  markMixedDone,
  markWarmupDone,
  recordStars,
  saveProgress,
  setUnlockAll,
  type StorageLike,
} from "./progress";

function createFakeStorage(initial: Record<string, string> = {}): StorageLike & {
  store: Record<string, string>;
} {
  const store: Record<string, string> = { ...initial };
  return {
    store,
    getItem(key: string) {
      return Object.prototype.hasOwnProperty.call(store, key) ? store[key] : null;
    },
    setItem(key: string, value: string) {
      store[key] = value;
    },
  };
}

describe("progress", () => {
  const c1 = MAP_ENTRIES[0] as ChapterEntry;
  const c2 = MAP_ENTRIES[1] as ChapterEntry;
  const m1 = MAP_ENTRIES[2];

  it("unlocks only entry 1 initially, and unlocks subsequent entries in order", () => {
    let p = emptyProgress();
    expect(isEntryUnlocked(MAP_ENTRIES, 0, p)).toBe(true);
    expect(isEntryUnlocked(MAP_ENTRIES, 1, p)).toBe(false);
    expect(isEntryUnlocked(MAP_ENTRIES, 2, p)).toBe(false);

    // Completing C1 warm-up alone does not complete C1 or unlock C2
    p = markWarmupDone(p, c1.id);
    expect(isEntryComplete(c1, p)).toBe(false);
    expect(isEntryUnlocked(MAP_ENTRIES, 1, p)).toBe(false);

    // Completing all puzzles in C1 completes C1 and unlocks C2
    for (const pid of c1.puzzles) {
      p = recordStars(p, pid, 2);
    }
    expect(isEntryComplete(c1, p)).toBe(true);
    expect(isEntryUnlocked(MAP_ENTRIES, 1, p)).toBe(true);
    expect(isEntryUnlocked(MAP_ENTRIES, 2, p)).toBe(false);

    // Completing C2 unlocks M1; completing M1 unlocks C3
    p = markWarmupDone(p, c2.id);
    for (const pid of c2.puzzles) {
      p = recordStars(p, pid, 3);
    }
    expect(isEntryUnlocked(MAP_ENTRIES, 2, p)).toBe(true);
    expect(isEntryComplete(m1, p)).toBe(false);
    expect(isEntryUnlocked(MAP_ENTRIES, 3, p)).toBe(false);

    p = markMixedDone(p, m1.id);
    expect(isEntryComplete(m1, p)).toBe(true);
    expect(isEntryUnlocked(MAP_ENTRIES, 3, p)).toBe(true);
  });

  it("locks a chapter's Puzzles step until its warm-up is done (or unlockAll)", () => {
    let p = emptyProgress();
    expect(isPuzzlesUnlocked(c1, p)).toBe(false);

    p = markWarmupDone(p, c1.id);
    expect(isPuzzlesUnlocked(c1, p)).toBe(true);
    expect(isPuzzlesUnlocked(c2, p)).toBe(false);

    const unlocked = setUnlockAll(emptyProgress(), true);
    expect(isPuzzlesUnlocked(c1, unlocked)).toBe(true);
    expect(isPuzzlesUnlocked(c2, unlocked)).toBe(true);
  });

  it("unlocks every entry when unlockAll is enabled", () => {
    const p = setUnlockAll(emptyProgress(), true);
    for (let i = 0; i < MAP_ENTRIES.length; i++) {
      expect(isEntryUnlocked(MAP_ENTRIES, i, p)).toBe(true);
    }
  });

  it("keeps only the best star rating per puzzle", () => {
    let p = emptyProgress();
    p = recordStars(p, "P1-01", 2);
    expect(p.bestStars["P1-01"]).toBe(2);

    p = recordStars(p, "P1-01", 1);
    expect(p.bestStars["P1-01"]).toBe(2);

    p = recordStars(p, "P1-01", 3);
    expect(p.bestStars["P1-01"]).toBe(3);

    p = recordStars(p, "P1-01", 2);
    expect(p.bestStars["P1-01"]).toBe(3);

    expect(chapterEarnedStars(c1, p)).toBe(3);
    expect(chapterMaxStars(c1)).toBe(c1.puzzles.length * 3);
  });

  it("saves and loads progress, and falls back to empty progress on missing or corrupted JSON", () => {
    const fake = createFakeStorage();
    expect(loadProgress(fake)).toEqual(emptyProgress());

    let p = markWarmupDone(emptyProgress(), "C1");
    p = recordStars(p, "P1-01", 3);
    saveProgress(p, fake);
    expect(loadProgress(fake)).toEqual(p);

    const corrupted = createFakeStorage({
      [PROGRESS_STORAGE_KEY]: "{not valid json!!!",
    });
    expect(() => loadProgress(corrupted)).not.toThrow();
    expect(loadProgress(corrupted)).toEqual(emptyProgress());

    const throwingStorage: StorageLike = {
      getItem() {
        throw new Error("storage disabled");
      },
      setItem() {
        throw new Error("quota exceeded");
      },
    };
    expect(() => loadProgress(throwingStorage)).not.toThrow();
    expect(loadProgress(throwingStorage)).toEqual(emptyProgress());
    expect(() => saveProgress(p, throwingStorage)).not.toThrow();
  });
});
