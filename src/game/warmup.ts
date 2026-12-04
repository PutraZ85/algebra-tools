import type { ChapterEntry, MapEntry, MixedEntry, WarmupItem } from "../content/chapters";

export interface WarmupRoundItem {
  item: WarmupItem;
  options: string[];
}

export interface WarmupRoundState {
  queue: WarmupRoundItem[];
  totalItems: number;
  missedIds: string[];
  firstTryCorrect: number;
  done: boolean;
}

export interface WarmupAnswerResult {
  state: WarmupRoundState;
  correct: boolean;
  item: WarmupItem;
}

export function shuffle<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function createWarmupRound(
  items: readonly WarmupItem[],
  rng: () => number = Math.random,
): WarmupRoundState {
  const queue: WarmupRoundItem[] = items.map((item) => ({
    item,
    options: shuffle(item.options, rng),
  }));
  return {
    queue,
    totalItems: queue.length,
    missedIds: [],
    firstTryCorrect: 0,
    done: queue.length === 0,
  };
}

export function createMixedRound(
  mixed: MixedEntry,
  entries: readonly MapEntry[],
  rng: () => number = Math.random,
): WarmupRoundState {
  const fromSet = new Set(mixed.from);
  const pool: WarmupItem[] = [];
  for (const entry of entries) {
    if (entry.kind === "chapter" && fromSet.has(entry.id)) {
      pool.push(...(entry as ChapterEntry).warmups);
    }
  }
  const picked = shuffle(pool, rng).slice(0, mixed.count);
  return createWarmupRound(picked, rng);
}

export function answerWarmup(
  state: WarmupRoundState,
  chosenId: string,
): WarmupAnswerResult {
  if (state.done || state.queue.length === 0) {
    throw new Error("Cannot answer a completed warm-up round");
  }

  const [head, ...rest] = state.queue;
  const correct = chosenId === head.item.answer;

  if (correct) {
    const wasMissed = state.missedIds.includes(head.item.id);
    const nextQueue = rest;
    return {
      state: {
        queue: nextQueue,
        totalItems: state.totalItems,
        missedIds: [...state.missedIds],
        firstTryCorrect: wasMissed ? state.firstTryCorrect : state.firstTryCorrect + 1,
        done: nextQueue.length === 0,
      },
      correct: true,
      item: head.item,
    };
  }

  const nextMissed = state.missedIds.includes(head.item.id)
    ? [...state.missedIds]
    : [...state.missedIds, head.item.id];

  return {
    state: {
      queue: [...rest, head],
      totalItems: state.totalItems,
      missedIds: nextMissed,
      firstTryCorrect: state.firstTryCorrect,
      done: false,
    },
    correct: false,
    item: head.item,
  };
}
