import { describe, expect, it } from "vitest";
import { FIX_1, FIX_2, FIX_3 } from "./fixtures";
import {
  calculate,
  cancelChoice,
  choose,
  newGame,
  playCard,
  undo,
  type GameState,
} from "./game";
import { FAKE_PENALTY } from "./scoring";

describe("game engine", () => {
  it("solves FIX-1 with optimal play (T03, T01, T04, calculate) in 3 strokes, 3 stars", () => {
    let step = newGame(FIX_1);
    expect(step.state).toEqual({
      puzzleId: "FIX-1",
      node: "n1",
      strokes: 0,
      history: [],
      solved: false,
    });
    expect(step.events).toEqual([]);

    step = playCard(FIX_1, step.state, "T03");
    expect(step.state.node).toBe("n2");
    expect(step.state.strokes).toBe(1);
    expect(step.events).toEqual([{ kind: "moved", card: "T03", from: "n1", to: "n2" }]);

    step = playCard(FIX_1, step.state, "T01");
    expect(step.state.node).toBe("n3");
    expect(step.state.strokes).toBe(2);

    step = playCard(FIX_1, step.state, "T04");
    expect(step.state.node).toBe("n4");
    expect(step.state.strokes).toBe(3);

    step = calculate(FIX_1, step.state);
    expect(step.state.node).toBe("n5");
    expect(step.state.strokes).toBe(3);
    expect(step.state.solved).toBe(true);
    expect(step.events).toEqual([
      { kind: "moved", card: "CALC", from: "n4", to: "n5" },
      { kind: "solved", strokes: 3, stars: 3 },
    ]);
  });

  it("applies fake penalty and reports trapNode t1 on FIX-1 F05 at n1", () => {
    const start = newGame(FIX_1).state;
    const step = playCard(FIX_1, start, "F05");
    expect(step.state.node).toBe("n1");
    expect(step.state.strokes).toBe(FAKE_PENALTY);
    expect(step.state.solved).toBe(false);
    expect(step.events).toEqual([{ kind: "fake", fakeId: "F05", trapNode: "t1" }]);
  });

  it("handles noEffect (1 stroke) and noCalc (0 strokes) on FIX-1 at n1", () => {
    let step = newGame(FIX_1);
    step = playCard(FIX_1, step.state, "T01");
    expect(step.state.node).toBe("n1");
    expect(step.state.strokes).toBe(1);
    expect(step.events).toEqual([{ kind: "noEffect", card: "T01" }]);

    step = calculate(FIX_1, step.state);
    expect(step.state.node).toBe("n1");
    expect(step.state.strokes).toBe(1);
    expect(step.events).toEqual([{ kind: "noCalc" }]);
  });

  it("solves FIX-2 with optimal play in 4 strokes, 3 stars", () => {
    let step = newGame(FIX_2);
    step = playCard(FIX_2, step.state, "T09");
    step = playCard(FIX_2, step.state, "T07");
    step = calculate(FIX_2, step.state);
    step = playCard(FIX_2, step.state, "T09");
    step = playCard(FIX_2, step.state, "T20");
    step = calculate(FIX_2, step.state);

    expect(step.state.node).toBe("n7");
    expect(step.state.strokes).toBe(4);
    expect(step.state.solved).toBe(true);
    expect(step.events).toEqual([
      { kind: "moved", card: "CALC", from: "n6", to: "n7" },
      { kind: "solved", strokes: 4, stars: 3 },
    ]);
  });

  it("solves FIX-3 optimally (T04, calculate, T03) in 2 strokes, 3 stars", () => {
    let step = newGame(FIX_3);
    step = playCard(FIX_3, step.state, "T04");
    step = calculate(FIX_3, step.state);
    step = playCard(FIX_3, step.state, "T03");

    expect(step.state.node).toBe("n6");
    expect(step.state.strokes).toBe(2);
    expect(step.state.solved).toBe(true);
    expect(step.events).toEqual([
      { kind: "moved", card: "T03", from: "n5", to: "n6" },
      { kind: "solved", strokes: 2, stars: 3 },
    ]);
  });

  it("handles multi-option choose on FIX-3 (T03 -> choose n3 -> T03, T01, T04, calculate) in 4 strokes, 2 stars", () => {
    let step = newGame(FIX_3);
    step = playCard(FIX_3, step.state, "T03");
    expect(step.state.strokes).toBe(0);
    expect(step.state.pending).toEqual({ card: "T03", options: ["n2", "n3"] });
    expect(step.events).toEqual([{ kind: "choose", card: "T03", options: ["n2", "n3"] }]);

    step = choose(FIX_3, step.state, "n3");
    expect(step.state.node).toBe("n3");
    expect(step.state.strokes).toBe(1);
    expect(step.state.pending).toBeUndefined();
    expect(step.events).toEqual([{ kind: "moved", card: "T03", from: "n1", to: "n3" }]);

    step = playCard(FIX_3, step.state, "T03");
    step = playCard(FIX_3, step.state, "T01");
    step = playCard(FIX_3, step.state, "T04");
    step = calculate(FIX_3, step.state);

    expect(step.state.node).toBe("n6");
    expect(step.state.strokes).toBe(4);
    expect(step.state.solved).toBe(true);
    expect(step.events).toEqual([
      { kind: "moved", card: "CALC", from: "n9", to: "n6" },
      { kind: "solved", strokes: 4, stars: 2 },
    ]);
  });

  it("clears pending with cancelChoice at no cost and rejects playCard while pending", () => {
    const start = newGame(FIX_3).state;
    const pendingStep = playCard(FIX_3, start, "T03");
    expect(pendingStep.state.pending).toBeDefined();

    const rejected = playCard(FIX_3, pendingStep.state, "T04");
    expect(rejected.events[0].kind).toBe("rejected");
    expect(rejected.state.pending).toEqual(pendingStep.state.pending);

    const cancelled = cancelChoice(pendingStep.state);
    expect(cancelled.state.pending).toBeUndefined();
    expect(cancelled.state.strokes).toBe(0);
    expect(cancelled.events).toEqual([]);
  });

  it("undoes a move keeping stroke count, and rejects undo at start", () => {
    const start = newGame(FIX_1).state;
    const undoAtStart = undo(start);
    expect(undoAtStart.events[0].kind).toBe("rejected");
    expect(undoAtStart.state.node).toBe("n1");

    const moved = playCard(FIX_1, start, "T03").state;
    expect(moved.node).toBe("n2");
    expect(moved.strokes).toBe(1);

    const undone = undo(moved);
    expect(undone.state.node).toBe("n1");
    expect(undone.state.strokes).toBe(1);
    expect(undone.state.history).toEqual([]);
    expect(undone.events).toEqual([{ kind: "undone" }]);
  });

  it("leaves input state unchanged for every function", () => {
    const checkImmutable = (s: GameState, fn: (state: GameState) => void) => {
      const snapshot = structuredClone(s);
      fn(s);
      expect(s).toEqual(snapshot);
    };

    const s0 = newGame(FIX_3).state;
    checkImmutable(s0, (s) => playCard(FIX_3, s, "T04"));
    checkImmutable(s0, (s) => playCard(FIX_3, s, "T03"));
    checkImmutable(s0, (s) => calculate(FIX_3, s));
    checkImmutable(s0, (s) => undo(s));

    const sPending = playCard(FIX_3, s0, "T03").state;
    checkImmutable(sPending, (s) => choose(FIX_3, s, "n2"));
    checkImmutable(sPending, (s) => cancelChoice(s));

    const sMoved = playCard(FIX_3, s0, "T04").state;
    checkImmutable(sMoved, (s) => calculate(FIX_3, s));
    checkImmutable(sMoved, (s) => undo(s));
  });

  it("rejects playing any card after the puzzle is solved", () => {
    let step = newGame(FIX_3);
    step = playCard(FIX_3, step.state, "T04");
    step = calculate(FIX_3, step.state);
    step = playCard(FIX_3, step.state, "T03");
    expect(step.state.solved).toBe(true);

    const afterSolved = playCard(FIX_3, step.state, "T01");
    expect(afterSolved.events[0].kind).toBe("rejected");
    expect(afterSolved.state.node).toBe("n6");
    expect(afterSolved.state.strokes).toBe(2);
  });
});
