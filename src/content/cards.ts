import cardsData from "./cards.json";

export type CardGroup = "number" | "index" | "pattern";

export interface ToolCard {
  id: string;
  group: CardGroup;
  name: string;
  formalEn: string;
  formalShort: string;
  formalBm: string;
  rule: string;
  lets: string;
  level1: string;
  level2: string;
  level3: string;
  watchOut: string;
  useWhen: string;
  example: string;
}

export interface FakeCard {
  id: string;
  name: string;
  rule: string;
  counter: string;
  realTools: string[];
  realNote: string;
}

interface CardsFile {
  version: string;
  tools: ToolCard[];
  fakes: FakeCard[];
}

const data = cardsData as CardsFile;

export const CARDS_VERSION: string = data.version;
export const TOOLS: readonly ToolCard[] = data.tools;
export const FAKES: readonly FakeCard[] = data.fakes;

const toolById = new Map<string, ToolCard>(TOOLS.map((tool) => [tool.id, tool]));

export function getTool(id: string): ToolCard | undefined {
  return toolById.get(id);
}
