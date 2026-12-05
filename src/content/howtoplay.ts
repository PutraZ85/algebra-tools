import howToPlayData from "./howtoplay.json";

export interface FlowItem {
  title: string;
  text: string;
}

export type StepEffect = "noEffect" | "noCalc";

export interface ExampleStep {
  tex: string;
  js: string;
  note: string;
  card?: string;
  effect?: StepEffect;
}

export interface WorkedExample {
  id: string;
  title: string;
  goal: string;
  best: number;
  steps: ExampleStep[];
}

export interface WarmupExample {
  id: string;
  tex: string;
  options: string[];
  answer: string;
  why: string;
}

export interface HowToPlayContent {
  version: string;
  intro: string;
  flow: FlowItem[];
  examples: WorkedExample[];
  warmupExamples: WarmupExample[];
  scoring: string[];
}

export const HOW_TO_PLAY: HowToPlayContent = howToPlayData as HowToPlayContent;
