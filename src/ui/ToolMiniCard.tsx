import type { ToolCard } from "../content/cards";
import { MathText, RuleLines } from "./MathText";

interface ToolMiniCardProps {
  tool: ToolCard;
  showLets?: boolean;
  className?: string;
  disabled?: boolean;
  onClick?: () => void;
  onInfo?: () => void;
  infoLabel?: string;
  infoShort?: string;
}

export function ToolMiniCard({
  tool,
  showLets = false,
  className,
  disabled = false,
  onClick,
  onInfo,
  infoLabel,
  infoShort = "i",
}: ToolMiniCardProps) {
  const body = (
    <>
      <span className="mini-card-name">{tool.name}</span>
      <span className="mini-card-formal">{tool.formalEn}</span>
      <RuleLines tex={tool.example} className="mini-card-example" />
      {showLets && (
        <span className="mini-card-lets">
          <MathText text={tool.lets} />
        </span>
      )}
    </>
  );

  if (onInfo) {
    return (
      <div className={`mini-card${className ? ` ${className}` : ""}`}>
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
        disabled={disabled}
        onClick={onClick}
      >
        {body}
      </button>
    );
  }

  return (
    <div className={`mini-card mini-card--static${className ? ` ${className}` : ""}`}>
      <div className="mini-card-play">{body}</div>
    </div>
  );
}
