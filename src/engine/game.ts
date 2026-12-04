import { FAKES, TOOLS } from "../content/cards";
import { FAKE_PENALTY, stars } from "./scoring";
import type { Puzzle } from "./types";

const TOOL_IDS = new Set(TOOLS.map((t) => t.id));
const FAKE_IDS = new Set(FAKES.map((f) => f.id));

export interface PendingChoice {
  card: string;
  options: string[];
}

export interface GameState {
  puzzleId: string;
  node: string;
  strokes: number;
  history: string[];
  pending?: PendingChoice;
  solved: boolean;
}

export type GameEvent =
  | { kind: "moved"; card: string; from: string; to: string }
  | { kind: "choose"; card: string; options: string[] }
  | { kind: "noEffect"; card: string }
  | { kind: "fake"; fakeId: string; trapNode?: string }
  | { kind: "noCalc" }
  | { kind: "undone" }
  | { kind: "solved"; strokes: number; stars: 1 | 2 | 3 }
  | { kind: "rejected"; reason: string };

export interface GameStep {
  state: GameState;
  events: GameEvent[];
}

function cloneState(s: GameState): GameState {
  const next: GameState = {
    puzzleId: s.puzzleId,
    node: s.node,
    strokes: s.strokes,
    history: [...s.history],
    solved: s.solved,
  };
  if (s.pending) {
    next.pending = {
      card: s.pending.card,
      options: [...s.pending.options],
    };
  }
  return next;
}

function reject(s: GameState, reason: string): GameStep {
  return {
    state: cloneState(s),
    events: [{ kind: "rejected", reason }],
  };
}

function applyMove(p: Puzzle, s: GameState, card: string, to: string, cost: number): GameStep {
  const nextStrokes = s.strokes + cost;
  const isSolved = p.targets.includes(to);
  const nextState: GameState = {
    puzzleId: s.puzzleId,
    node: to,
    strokes: nextStrokes,
    history: [...s.history, s.node],
    solved: isSolved,
  };

  const events: GameEvent[] = [{ kind: "moved", card, from: s.node, to }];
  if (isSolved) {
    events.push({
      kind: "solved",
      strokes: nextStrokes,
      stars: stars(p.par, nextStrokes),
    });
  }

  return { state: nextState, events };
}

export function newGame(p: Puzzle): GameStep {
  return {
    state: {
      puzzleId: p.id,
      node: p.start,
      strokes: 0,
      history: [],
      solved: false,
    },
    events: [],
  };
}

export function playCard(p: Puzzle, s: GameState, cardId: string): GameStep {
  if (s.solved) {
    return reject(s, "Puzzle is already solved");
  }
  if (s.pending) {
    return reject(s, "A choice is pending");
  }
  if (!p.hand.includes(cardId)) {
    return reject(s, `Card "${cardId}" is not in hand`);
  }

  if (FAKE_IDS.has(cardId)) {
    const fakeMove = p.moves.find((m) => m.from === s.node && m.card === cardId);
    const nextState: GameState = {
      ...cloneState(s),
      strokes: s.strokes + FAKE_PENALTY,
    };
    return {
      state: nextState,
      events: [{ kind: "fake", fakeId: cardId, trapNode: fakeMove?.to }],
    };
  }

  if (TOOL_IDS.has(cardId)) {
    const matching = p.moves.filter((m) => m.from === s.node && m.card === cardId);
    if (matching.length === 0) {
      return {
        state: {
          ...cloneState(s),
          strokes: s.strokes + 1,
        },
        events: [{ kind: "noEffect", card: cardId }],
      };
    }
    if (matching.length === 1) {
      return applyMove(p, s, cardId, matching[0].to, 1);
    }
    const options = matching.map((m) => m.to);
    return {
      state: {
        ...cloneState(s),
        pending: { card: cardId, options: [...options] },
      },
      events: [{ kind: "choose", card: cardId, options }],
    };
  }

  return reject(s, `Unknown card "${cardId}"`);
}

export function choose(p: Puzzle, s: GameState, toNodeId: string): GameStep {
  if (s.solved) {
    return reject(s, "Puzzle is already solved");
  }
  if (!s.pending) {
    return reject(s, "No choice is pending");
  }
  if (!s.pending.options.includes(toNodeId)) {
    return reject(s, `Node "${toNodeId}" is not a valid choice`);
  }

  const cost = s.pending.card === "CALC" ? 0 : 1;
  return applyMove(p, s, s.pending.card, toNodeId, cost);
}

export function cancelChoice(s: GameState): GameStep {
  const nextState: GameState = {
    puzzleId: s.puzzleId,
    node: s.node,
    strokes: s.strokes,
    history: [...s.history],
    solved: s.solved,
  };
  return { state: nextState, events: [] };
}

export function calculate(p: Puzzle, s: GameState): GameStep {
  if (s.solved) {
    return reject(s, "Puzzle is already solved");
  }
  if (s.pending) {
    return reject(s, "A choice is pending");
  }

  const matching = p.moves.filter((m) => m.from === s.node && m.card === "CALC");
  if (matching.length === 0) {
    return {
      state: cloneState(s),
      events: [{ kind: "noCalc" }],
    };
  }
  if (matching.length === 1) {
    return applyMove(p, s, "CALC", matching[0].to, 0);
  }

  const options = matching.map((m) => m.to);
  return {
    state: {
      ...cloneState(s),
      pending: { card: "CALC", options: [...options] },
    },
    events: [{ kind: "choose", card: "CALC", options }],
  };
}

export function undo(s: GameState): GameStep {
  if (s.solved) {
    return reject(s, "Puzzle is already solved");
  }
  if (s.pending) {
    return reject(s, "A choice is pending");
  }
  if (s.history.length === 0) {
    return reject(s, "Nothing to undo");
  }

  const nextHistory = s.history.slice(0, -1);
  const prevNode = s.history[s.history.length - 1];
  return {
    state: {
      puzzleId: s.puzzleId,
      node: prevNode,
      strokes: s.strokes,
      history: nextHistory,
      solved: false,
    },
    events: [{ kind: "undone" }],
  };
}
