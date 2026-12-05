import tutorialData from "./tutorial.json";
import type { Puzzle } from "../engine/types";

export interface TutorialEntry {
  id: string;
  title: string;
  puzzle: Puzzle;
  coach: Record<string, string>;
}

interface TutorialFile {
  version: string;
  tutorials: TutorialEntry[];
}

const data = tutorialData as TutorialFile;

export const TUTORIALS_VERSION: string = data.version;
export const TUTORIALS: readonly TutorialEntry[] = data.tutorials;
