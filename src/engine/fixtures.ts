import type { Puzzle } from "./types";

export const FIX_1: Puzzle = {
  id: "FIX-1",
  tier: 2,
  kind: "simplify",
  goal: "Simplify $3(x - 4) + 2x$",
  start: "n1",
  targets: ["n5"],
  par: 3,
  hand: ["T03", "T01", "T04", "T02", "F05"],
  nodes: [
    { id: "n1", tex: "3(x - 4) + 2x", js: "3*(x-4)+2*x" },
    { id: "n2", tex: "3x - 12 + 2x", js: "3*x-12+2*x" },
    { id: "n3", tex: "3x + 2x - 12", js: "3*x+2*x-12" },
    { id: "n4", tex: "(3 + 2)x - 12", js: "(3+2)*x-12" },
    { id: "n5", tex: "5x - 12", js: "5*x-12" },
    { id: "t1", tex: "3x - 4 + 2x", trap: true, js: "3*x-4+2*x" },
  ],
  moves: [
    { from: "n1", to: "n2", card: "T03" },
    { from: "n2", to: "n3", card: "T01" },
    { from: "n3", to: "n4", card: "T04" },
    { from: "n4", to: "n5", card: "CALC" },
    { from: "n1", to: "t1", card: "F05" },
  ],
};

export const FIX_2: Puzzle = {
  id: "FIX-2",
  tier: 2,
  kind: "solve",
  goal: "Solve $3x + 4 = 19$",
  solutions: [5],
  start: "n1",
  targets: ["n7"],
  par: 4,
  hand: ["T09", "T07", "T20", "T08"],
  nodes: [
    { id: "n1", tex: "3x + 4 = 19", lhs: "3*x+4", rhs: "19" },
    { id: "n2", tex: "3x + 4 - 4 = 19 - 4", lhs: "3*x+4-4", rhs: "19-4" },
    { id: "n3", tex: "3x = 19 - 4", lhs: "3*x", rhs: "19-4" },
    { id: "n4", tex: "3x = 15", lhs: "3*x", rhs: "15" },
    { id: "n5", tex: "\\frac{3x}{3} = \\frac{15}{3}", lhs: "3*x/3", rhs: "15/3" },
    { id: "n6", tex: "x = \\frac{15}{3}", lhs: "x", rhs: "15/3" },
    { id: "n7", tex: "x = 5", lhs: "x", rhs: "5" },
  ],
  moves: [
    { from: "n1", to: "n2", card: "T09" },
    { from: "n2", to: "n3", card: "T07" },
    { from: "n3", to: "n4", card: "CALC" },
    { from: "n4", to: "n5", card: "T09" },
    { from: "n5", to: "n6", card: "T20" },
    { from: "n6", to: "n7", card: "CALC" },
  ],
};
