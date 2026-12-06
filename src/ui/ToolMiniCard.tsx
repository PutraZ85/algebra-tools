import type { CSSProperties } from "react";
import type { ToolCard } from "../content/cards";
import { CardIcon, getGroupTheme } from "./CardIcon";
import { MathText, RuleLines } from "./MathText";

interface ToolMiniCardProps {
  tool: ToolCard;
  showLets?: boolean;
  variant?: "default" | "hand";
  selected?: boolean;
  className?: string;
  style?: CSSProperties;
  disabled?: boolean;
  onClick?: () => void;
  onInfo?: () => void;
  infoLabel?: string;
  infoShort?: string;
}

export function ToolMiniCard({
  tool,
  showLets = false,
  variant = "default",
  selected = false,
  className,
  style,
  disabled = false,
  onClick,
  onInfo,
  infoLabel,
  infoShort = "i",
}: ToolMiniCardProps) {
  const theme = getGroupTheme(tool.group);
  const cardVars = {
    "--card-frame": theme.frame,
    "--card-tint": theme.tint,
    "--card-group-ink": theme.ink,
    ...style,
  } as CSSProperties;

  if (variant === "hand") {
    return (
      <div
        className={`hand-card${selected ? " hand-card--selected" : ""}${className ? ` ${className}` : ""}`}
        style={cardVars}
      >
        {onInfo && (
          <button
            type="button"
            className="hand-card-info"
            aria-label={infoLabel}
            onClick={onInfo}
          >
            <span className="hand-card-info-dot">{infoShort}</span>
          </button>
        )}
        <button
          type="button"
          className="hand-card-play"
          disabled={disabled}
          aria-pressed={selected}
          onClick={onClick}
        >
          <span className="hand-card-icon-circle">
            <CardIcon id={tool.id} size={20} color={theme.ink} />
          </span>
          <span className="hand-card-name">{tool.name}</span>
          <span className="hand-card-formal">{tool.formalShort}</span>
          <RuleLines tex={tool.example} className="hand-card-example" />
        </button>
      </div>
    );
  }

  const body = (
    <span className="mini-card-inner">
      <span className="mini-card-head">
        <span className="mini-card-icon-circle">
          <CardIcon id={tool.id} size={20} color={theme.ink} />
        </span>
        <span className="mini-card-titles">
          <span className="mini-card-name">{tool.name}</span>
          <span className="mini-card-formal">{tool.formalEn}</span>
        </span>
      </span>
      <RuleLines tex={tool.example} className="mini-card-example" />
      {showLets && (
        <span className="mini-card-lets">
          <MathText text={tool.lets} />
        </span>
      )}
    </span>
  );

  if (onInfo) {
    return (
      <div
        className={`mini-card${className ? ` ${className}` : ""}`}
        style={cardVars}
      >
        <button
          type="button"
          className="mini-card-play"
          disabled={disabled}
          onClick={onClick}
        >
          {body}
        </button>
        <button
          type="button"
          className="mini-card-info"
          aria-label={infoLabel}
          onClick={onInfo}
        >
          {infoShort}
        </button>
      </div>
    );
  }

  if (onClick) {
    return (
      <button
        type="button"
        className={`warmup-option${className ? ` ${className}` : ""}`}
        style={cardVars}
        disabled={disabled}
        onClick={onClick}
      >
        {body}
      </button>
    );
  }

  return (
    <div
      className={`mini-card mini-card--static${className ? ` ${className}` : ""}`}
      style={cardVars}
    >
      <div className="mini-card-play">{body}</div>
    </div>
  );
}
