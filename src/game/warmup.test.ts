import { describe, expect, it } from "vitest";
import { MAP_ENTRIES, type ChapterEntry } from "../content/chapters";
import { answerWarmup, createWarmupRound } from "./warmup";

function makeSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

describe("warmup logic", () => {
  const c1 = MAP_ENTRIES[0] as ChapterEntry;

  it("moves wrong answers to the end of the queue and ends only when all are answered correctly", () => {
    let state = createWarmupRound(c1.warmups, makeSeededRng(42));
    expect(state.totalItems).toBe(c1.warmups.length);
    expect(state.done).toBe(false);

    // Answer item 0 wrong
    const firstItem = state.queue[0].item;
    const wrongOption = firstItem.options.find((o) => o !== firstItem.answer)!;
    const res1 = answerWarmup(state, wrongOption);
    expect(res1.correct).toBe(false);
    expect(res1.state.done).toBe(false);
    expect(res1.state.queue).toHaveLength(c1.warmups.length);
    expect(res1.state.queue[res1.state.queue.length - 1].item.id).toBe(firstItem.id);
    expect(res1.state.firstTryCorrect).toBe(0);

    // Answer the remaining 4 items correctly on first try
    state = res1.state;
    for (let i = 0; i < c1.warmups.length - 1; i++) {
      const curr = state.queue[0].item;
      const res = answerWarmup(state, curr.answer);
      expect(res.correct).toBe(true);
      state = res.state;
    }

    // The missed item is now back at the front; round is not done yet
    expect(state.done).toBe(false);
    expect(state.queue).toHaveLength(1);
    expect(state.queue[0].item.id).toBe(firstItem.id);
    expect(state.firstTryCorrect).toBe(c1.warmups.length - 1);

    // Answer the retried item correctly -> round finishes, firstTryCorrect stays N - 1
    const finalRes = answerWarmup(state, firstItem.answer);
    expect(finalRes.correct).toBe(true);
    expect(finalRes.state.done).toBe(true);
    expect(finalRes.state.queue).toHaveLength(0);
    expect(finalRes.state.firstTryCorrect).toBe(c1.warmups.length - 1);
  });

  it("counts firstTryCorrect as totalItems when every item is right on the first try", () => {
    let state = createWarmupRound(c1.warmups, makeSeededRng(7));
    while (!state.done) {
      const curr = state.queue[0].item;
      state = answerWarmup(state, curr.answer).state;
    }
    expect(state.firstTryCorrect).toBe(c1.warmups.length);
  });
});
