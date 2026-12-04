import { useState } from "react";
import { getTool, type FakeCard, type ToolCard } from "../content/cards";
import { en } from "../i18n/en";
import { MathText, Tex } from "./MathText";

type GameCardProps =
  | { kind: "tool"; card: ToolCard }
  | { kind: "fake"; card: FakeCard };

function resolveToolNames(ids: string[]): string[] {
  return ids.map((id) => {
    const tool = getTool(id);
    if (!tool) {
      throw new Error(`Unknown tool id referenced on fake card: ${id}`);
    }
    return tool.name;
  });
}

export function GameCard(props: GameCardProps) {
  const [flipped, setFlipped] = useState(false);

  const toggleFlip = () => {
    setFlipped((prev) => !prev);
  };

  return (
    <button
      type="button"
      className={`game-card${flipped ? " is-flipped" : ""}`}
      aria-pressed={flipped}
      onClick={toggleFlip}
    >
      <span className="game-card-inner">
        <span className="game-card-face game-card-front" aria-hidden={flipped}>
          <span className="game-card-name">{props.card.name}</span>
          <Tex tex={props.card.rule} className="game-card-rule" />
        </span>

        <span className="game-card-face game-card-back" aria-hidden={!flipped}>
          {props.kind === "tool" ? (
            <ToolCardBack card={props.card} />
          ) : (
            <FakeCardBack card={props.card} />
          )}
        </span>
      </span>
    </button>
  );
}

function ToolCardBack({ card }: { card: ToolCard }) {
  return (
    <>
      <span className={`game-card-stripe game-card-stripe--${card.group}`} />
      <span className="game-card-back-body">
        <span className="tool-back-header">
          <span className="tool-formal-en">{card.formalEn}</span>
          <span className="tool-formal-bm">{card.formalBm}</span>
          <span className="tool-lets">
            <MathText text={card.lets} />
          </span>
        </span>

        <span className="tool-row">
          <span className="tool-row-label">{en.card.level1Label}</span>
          <span className="tool-row-value">
            <MathText text={card.level1} />
          </span>
        </span>

        <span className="tool-row">
          <span className="tool-row-label">{en.card.level2Label}</span>
          <span className="tool-row-value">
            <MathText text={card.level2} />
          </span>
        </span>

        <span className="tool-row">
          <span className="tool-row-label">{en.card.level3Label}</span>
          <span className="tool-row-value">
            <MathText text={card.level3} />
          </span>
        </span>

        <span className="tool-row tool-row--watch">
          <span className="tool-row-label">{en.card.watchOutLabel}</span>
          <span className="tool-row-value">
            <MathText text={card.watchOut} />
          </span>
        </span>
      </span>
    </>
  );
}

function FakeCardBack({ card }: { card: FakeCard }) {
  const realToolNames = resolveToolNames(card.realTools);

  return (
    <span className="game-card-back-body fake-back-body">
      <span className="fake-stamp">{en.card.fakeStamp}</span>

      <span className="fake-counter">
        <MathText text={card.counter} />
      </span>

      <span className="fake-instead">
        <span className="fake-instead-label">{en.card.useInsteadLabel}</span>
        <span className="fake-instead-tools">{realToolNames.join(", ")}</span>
        <span className="fake-instead-note">
          <MathText text={card.realNote} />
        </span>
      </span>
    </span>
  );
}
