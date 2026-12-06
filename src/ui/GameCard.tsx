import { useState, type CSSProperties } from "react";
import { getTool, type FakeCard, type ToolCard } from "../content/cards";
import { en } from "../i18n/en";
import { CardIcon, getGroupTheme, type CardGroupKey } from "./CardIcon";
import { MathText, RuleLines } from "./MathText";

type GameCardProps =
  | { kind: "tool"; card: ToolCard; className?: string; onCardClick?: () => void }
  | { kind: "fake"; card: FakeCard; className?: string; onCardClick?: () => void };

function resolveRealTools(ids: string[]): ToolCard[] {
  return ids.map((id) => {
    const tool = getTool(id);
    if (!tool) {
      throw new Error(`Unknown tool id referenced on mistake card: ${id}`);
    }
    return tool;
  });
}

export function GameCard(props: GameCardProps) {
  const [flipped, setFlipped] = useState(false);
  const customClick = props.onCardClick;

  const handleClick = () => {
    if (customClick) {
      customClick();
    } else {
      setFlipped((prev) => !prev);
    }
  };

  const isFake = props.kind === "fake";
  const groupKey: CardGroupKey = isFake ? "mistake" : props.card.group;
  const theme = getGroupTheme(groupKey);

  const cardVars = {
    "--card-frame": theme.frame,
    "--card-pill": theme.pill,
    "--card-pill-ink": theme.pillInk,
    "--card-tint": theme.tint,
    "--card-group-ink": theme.ink,
  } as CSSProperties;

  return (
    <button
      type="button"
      className={`game-card${flipped && !customClick ? " is-flipped" : ""}${props.className ? ` ${props.className}` : ""}`}
      style={cardVars}
      aria-pressed={customClick ? undefined : flipped}
      onClick={handleClick}
    >
      <span className="game-card-inner">
        <span
          className={`game-card-face game-card-front${isFake ? " game-card-front--mistake" : ""}`}
          aria-hidden={flipped}
        >
          <span className="game-card-top">
            <span className="game-card-pill">{theme.label}</span>
            <span className="game-card-id">{props.card.id}</span>
          </span>

          <span className="game-card-icon-circle">
            <CardIcon
              id={isFake ? "MISTAKE" : props.card.id}
              size={30}
              color={theme.ink}
            />
          </span>

          <span className="game-card-name">{props.card.name}</span>

          {props.kind === "tool" ? (
            <>
              <span className="tool-front-formals">
                <span className="tool-front-formal-en">{props.card.formalEn}</span>
                <span className="tool-front-formal-bm">{props.card.formalBm}</span>
              </span>
              <RuleLines tex={props.card.example} className="game-card-example-box" />
              <span className="game-card-lookfor">
                <span className="game-card-lookfor-label">{en.card.useWhenLabel}: </span>
                <MathText text={props.card.useWhen} />
              </span>
            </>
          ) : (
            <span className="mistake-wrong-panel">
              <span className="wrong-rule-tag">{en.card.wrongRuleLabel}</span>
              <RuleLines tex={props.card.rule} className="mistake-front-rule" />
            </span>
          )}
        </span>

        <span
          className={`game-card-face game-card-back${isFake ? " game-card-back--mistake" : ""}`}
          aria-hidden={!flipped}
        >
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
    <span className="game-card-back-body">
      <span className="tool-back-header">
        <span className="tool-lets">
          <MathText text={card.lets} />
        </span>
        <span className="tool-use-when">
          <span className="tool-row-label">{en.card.useWhenLabel}</span>
          <span className="tool-row-value">
            <MathText text={card.useWhen} />
          </span>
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
  );
}

function FakeCardBack({ card }: { card: FakeCard }) {
  const realTools = resolveRealTools(card.realTools);

  return (
    <span className="game-card-back-body mistake-back-body">
      <span className="mistake-right-way">
        <span className="mistake-section-label mistake-section-label--right">
          {en.card.rightWayLabel}
        </span>
        {realTools.map((tool) => (
          <span key={tool.id} className="mistake-right-tool">
            <span className="mistake-right-tool-name">{tool.name}</span>
            <RuleLines tex={tool.rule} className="mistake-right-rule" />
          </span>
        ))}
      </span>

      <span className="mistake-wrong-block">
        <span className="mistake-section-label mistake-section-label--wrong">
          {en.card.theMistakeLabel}
        </span>
        <span className="mistake-wrong-panel mistake-wrong-panel--small">
          <span className="wrong-rule-tag">{en.card.wrongRuleLabel}</span>
          <RuleLines tex={card.rule} className="mistake-wrong-rule" />
        </span>
      </span>

      <span className="mistake-why-block">
        <span className="mistake-section-label">{en.card.whyItFailsLabel}</span>
        <span className="mistake-why-value">
          <MathText text={card.counter} />
        </span>
      </span>

      <span className="mistake-note">
        <MathText text={card.realNote} />
      </span>
    </span>
  );
}
