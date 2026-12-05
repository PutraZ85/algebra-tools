import balancingData from "./balancing.json";

export interface BalancingStep {
  tex: string;
  note: string;
}

export interface BalancingMethod {
  title: string;
  steps: BalancingStep[];
}

export interface BalancingExample {
  goal: string;
  equality: BalancingMethod;
  moving: BalancingMethod;
  same: string;
}

export interface BalancingBreak {
  id: string;
  title: string;
  wrong: BalancingStep;
  right: BalancingStep[];
  mistake?: string;
}

export interface BalancingContent {
  version: string;
  title: string;
  intro: string;
  example: BalancingExample;
  works: string[];
  breaks: BalancingBreak[];
  closing: string;
}

export const BALANCING: BalancingContent = balancingData as BalancingContent;
