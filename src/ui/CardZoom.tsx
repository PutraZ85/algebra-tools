import { useEffect, useRef } from "react";
import type { FakeCard, ToolCard } from "../content/cards";
import { en } from "../i18n/en";
import { GameCard } from "./GameCard";

export type ZoomCardEntry =
  | { kind: "tool"; card: ToolCard }
  | { kind: "fake"; card: FakeCard };

interface CardZoomProps {
  entry: ZoomCardEntry;
  closeLabel: string;
  onClose: () => void;
  playLabel?: string;
  onPlay?: () => void;
  onOpenBalancing?: () => void;
}

export function CardZoom({
  entry,
  closeLabel,
  onClose,
  playLabel,
  onPlay,
  onOpenBalancing,
}: CardZoomProps) {
  const primaryFocusRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    primaryFocusRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const showBalancing =
    entry.kind === "tool" && entry.card.id === "T09" && Boolean(onOpenBalancing);

  return (
    <div
      className="card-zoom-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={entry.card.name}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="card-zoom-stage">
        {entry.kind === "tool" ? (
          <GameCard
            kind="tool"
            card={entry.card}
            className="game-card--zoomed"
            onCardClick={onClose}
          />
        ) : (
          <GameCard
            kind="fake"
            card={entry.card}
            className="game-card--zoomed"
            onCardClick={onClose}
          />
        )}

        <div className="card-zoom-actions">
          {onPlay && playLabel ? (
            <>
              <button
                ref={primaryFocusRef}
                type="button"
                className="card-zoom-play-btn btn-primary"
                onClick={onPlay}
              >
                {playLabel}
              </button>
              <button
                type="button"
                className="card-zoom-back-btn"
                onClick={onClose}
              >
                {closeLabel}
              </button>
            </>
          ) : (
            <button
              ref={primaryFocusRef}
              type="button"
              className="card-zoom-back-btn"
              onClick={onClose}
            >
              {closeLabel}
            </button>
          )}

          {showBalancing && (
            <button
              type="button"
              className="howto-balancing-btn"
              onClick={onOpenBalancing}
            >
              {en.balancing.openButton}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
