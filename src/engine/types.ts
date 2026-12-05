export type PuzzleKind = "simplify" | "solve";

export interface SamplePoint {
  x: number;
  y?: number;
}

export interface ExprNode {
  id: string;
  tex: string;
  trap?: boolean;
  js?: string;
  lhs?: string;
  rhs?: string;
}

export interface Move {
  from: string;
  to: string;
  card: string;
  say?: string;
}

export interface Puzzle {
  id: string;
  tier: 1 | 2 | 3;
  kind: PuzzleKind;
  goal: string;
  start: string;
  targets: string[];
  par: number;
  hand: string[];
  nodes: ExprNode[];
  moves: Move[];
  solutions?: number[];
  samples?: SamplePoint[];
}

export const DEFAULT_SAMPLES: readonly SamplePoint[] = [
  { x: -2.7, y: 1.3 },
  { x: 0.6, y: -0.8 },
  { x: 1.9, y: 2.2 },
  { x: 4.3, y: 3.1 },
];
