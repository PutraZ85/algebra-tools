import puzzlesData from "./puzzles.json";
import type { Puzzle } from "../engine/types";

interface PuzzlesFile {
  version: string;
  puzzles: Puzzle[];
}

const data = puzzlesData as PuzzlesFile;

export const PUZZLES_VERSION: string = data.version;
export const PUZZLES: Puzzle[] = data.puzzles;
