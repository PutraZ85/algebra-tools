import tutorialData from "./tutorial.json";
import type { Puzzle } from "../engine/types";

interface TutorialFile {
  puzzle: Puzzle;
  coach: Record<string, string>;
}

const data = tutorialData as TutorialFile;

export const TUTORIAL_PUZZLE: Puzzle = data.puzzle;
export const TUTORIAL_COACH: Record<string, string> = data.coach;
