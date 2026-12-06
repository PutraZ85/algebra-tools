import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { getTool, type ToolCard } from "../content/cards";
import { MAP_ENTRIES, type ChapterEntry } from "../content/chapters";
import { PUZZLES } from "../content/puzzles";
import type { Puzzle } from "../engine/types";
import {
  entryEarnedStars,
  entryMaxStars,
  isPuzzlesUnlocked,
  isWarmupDone,
  type Progress,
} from "../game/progress";
import { en } from "../i18n/en";
import { CardZoom } from "../ui/CardZoom";
import { MathText } from "../ui/MathText";
import { ToolMiniCard } from "../ui/ToolMiniCard";

const PUZZLE_BY_ID = new Map<string, Puzzle>(PUZZLES.map((p) => [p.id, p]));

function BackChevron() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M15 18l-6-6 6-6" />
    </svg>
  );
}

function PadlockSmall() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="5" y="11" width="14" height="10" rx="2.5" />
      <path d="M8 11V7.5a4 4 0 0 1 8 0V11" />
    </svg>
  );
}

interface ChapterScreenProps {
  chapter: ChapterEntry;
  progress: Progress;
  onBack: () => void;
  onStartWarmup: () => void;
  onSelectPuzzle: (puzzleId: string) => void;
  onOpenBalancing: () => void;
}

export function ChapterScreen({
  chapter,
  progress,
  onBack,
  onStartWarmup,
  onSelectPuzzle,
  onOpenBalancing,
}: ChapterScreenProps) {
  const tools: ToolCard[] = chapter.tools.map((id) => {
    const tool = getTool(id);
    if (!tool) throw new Error(`Unknown tool id in chapter ${chapter.id}: ${id}`);
    return tool;
  });

  const puzzles: Puzzle[] = chapter.puzzles.map((id) => {
    const puzzle = PUZZLE_BY_ID.get(id);
    if (!puzzle) throw new Error(`Unknown puzzle id in chapter ${chapter.id}: ${id}`);
    return puzzle;
  });

  const chapterNumber = useMemo(() => {
    const chapters = MAP_ENTRIES.filter((entry) => entry.kind === "chapter");
    const idx = chapters.findIndex((entry) => entry.id === chapter.id);
    return idx >= 0 ? idx + 1 : 1;
  }, [chapter.id]);

  const warmupDone = isWarmupDone(chapter.id, progress);
  const puzzlesUnlocked = isPuzzlesUnlocked(chapter, progress);
  const earnedStars = entryEarnedStars(chapter, progress);
  const maxStars = entryMaxStars(chapter);
  const solvedCount = puzzles.filter(
    (p) => progress.bestStars[p.id] !== undefined,
  ).length;
  const allPuzzlesDone = solvedCount === puzzles.length;
  const firstUnsolvedIdx = puzzles.findIndex(
    (p) => progress.bestStars[p.id] === undefined,
  );

  const [zoomedToolId, setZoomedToolId] = useState<string | null>(null);
  const [puzzlesOpen, setPuzzlesOpen] = useState<boolean>(puzzlesUnlocked);
  const cardBtnRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const returnFocusIdRef = useRef<string | null>(null);

  const zoomedTool = zoomedToolId ? getTool(zoomedToolId) : undefined;

  useEffect(() => {
    if (!zoomedToolId && returnFocusIdRef.current) {
      const id = returnFocusIdRef.current;
      returnFocusIdRef.current = null;
      cardBtnRefs.current.get(id)?.focus();
    }
  }, [zoomedToolId]);

  const handleOpenCard = (toolId: string) => {
    returnFocusIdRef.current = toolId;
    setZoomedToolId(toolId);
  };

  const handleCloseZoom = () => {
    setZoomedToolId(null);
  };

  const stage1State = "done";
  const stage2State = warmupDone ? "done" : "current";
  const stage3State = !puzzlesUnlocked
    ? "locked"
    : allPuzzlesDone
      ? "done"
      : "current";

  let ctaLabel: string;
  let ctaAction: () => void;
  if (!warmupDone && !puzzlesUnlocked) {
    ctaLabel = en.chapter.startWarmupButton;
    ctaAction = onStartWarmup;
  } else if (firstUnsolvedIdx >= 0) {
    ctaLabel = en.chapter.continuePuzzleButton(
      firstUnsolvedIdx + 1,
      puzzles.length,
    );
    ctaAction = () => onSelectPuzzle(puzzles[firstUnsolvedIdx].id);
  } else if (!warmupDone) {
    ctaLabel = en.chapter.startWarmupButton;
    ctaAction = onStartWarmup;
  } else {
    ctaLabel = en.chapter.backToMapButton;
    ctaAction = onBack;
  }

  return (
    <main className="chapter-screen">
      <header className="chapter-top-bar">
        <button
          type="button"
          className="play-back-circle"
          aria-label={en.chapter.backButton}
          onClick={onBack}
        >
          <BackChevron />
        </button>
        <div className="chapter-title-group">
          <span className="chapter-kicker">
            {en.chapter.chapterLabel(chapterNumber)}
          </span>
          <h1 className="chapter-heading">{chapter.title}</h1>
        </div>
      </header>

      <p className="chapter-intro">{chapter.intro}</p>

      <section className="chapter-cards-panel" aria-label={en.chapter.stageMeetTitle}>
        <div className="chapter-cards-kicker">{en.chapter.newCardsHeading}</div>
        <div className="chapter-dealt-fan" data-count={tools.length}>
          {tools.map((tool, idx) => {
            const total = tools.length;
            const mid = (total - 1) / 2;
            const offset = idx - mid;
            const zOrder = total - Math.round(Math.abs(offset));
            const fanStyle = {
              "--fan-rot": `${(offset * 6).toFixed(2)}deg`,
              "--fan-y": `${Math.round(offset * offset * 5)}px`,
              "--fan-z": zOrder,
            } as CSSProperties;

            const setBtnRef = (el: HTMLButtonElement | null) => {
              if (el) {
                cardBtnRefs.current.set(tool.id, el);
              } else {
                cardBtnRefs.current.delete(tool.id);
              }
            };

            return (
              <ToolMiniCard
                key={tool.id}
                tool={tool}
                variant="hand"
                buttonRef={setBtnRef}
                style={fanStyle}
                onClick={() => handleOpenCard(tool.id)}
              />
            );
          })}
        </div>
        {chapter.tools.includes("T09") && (
          <button
            type="button"
            className="howto-balancing-btn chapter-balancing-btn"
            onClick={onOpenBalancing}
          >
            {en.balancing.openButton}
          </button>
        )}
      </section>

      <section className="chapter-stages" aria-label={chapter.title}>
        <button
          type="button"
          className="stage-row"
          onClick={() => {
            if (tools[0]) handleOpenCard(tools[0].id);
          }}
        >
          <span className={`stage-badge stage-badge--${stage1State}`} aria-hidden="true">
            ✓
          </span>
          <span className="stage-copy">
            <span className="stage-title">{en.chapter.stageMeetTitle}</span>
            <span className="stage-status">
              {en.chapter.newCardsCount(tools.length)}
            </span>
          </span>
        </button>

        <button
          type="button"
          className="stage-row"
          onClick={onStartWarmup}
        >
          <span className={`stage-badge stage-badge--${stage2State}`} aria-hidden="true">
            {stage2State === "done" ? "✓" : "2"}
          </span>
          <span className="stage-copy">
            <span className="stage-title">{en.chapter.stageWarmupTitle}</span>
            <span className="stage-status">
              {warmupDone
                ? en.chapter.doneBadge
                : en.chapter.warmupQuestions(chapter.warmups.length)}
            </span>
          </span>
        </button>

        <div className="stage-puzzles-group">
          <button
            type="button"
            className="stage-row"
            disabled={!puzzlesUnlocked}
            aria-expanded={puzzlesUnlocked ? puzzlesOpen : false}
            onClick={() => setPuzzlesOpen((open) => !open)}
          >
            <span className={`stage-badge stage-badge--${stage3State}`} aria-hidden="true">
              {stage3State === "done" ? (
                "✓"
              ) : stage3State === "locked" ? (
                <PadlockSmall />
              ) : (
                "3"
              )}
            </span>
            <span className="stage-copy">
              <span className="stage-title">{en.chapter.stagePuzzlesTitle}</span>
              <span className="stage-status">
                {puzzlesUnlocked
                  ? en.chapter.puzzlesProgress(
                      earnedStars,
                      maxStars,
                      solvedCount,
                      puzzles.length,
                    )
                  : en.chapter.puzzlesLockedNote}
              </span>
            </span>
            {puzzlesUnlocked && (
              <span className="stage-chevron" aria-hidden="true">
                {puzzlesOpen ? "▴" : "▾"}
              </span>
            )}
          </button>

          {puzzlesUnlocked && puzzlesOpen && (
            <div className="puzzle-list">
              {puzzles.map((puzzle) => {
                const best = progress.bestStars[puzzle.id];
                const starsText = best
                  ? "★".repeat(best) + "☆".repeat(3 - best)
                  : "☆☆☆";

                return (
                  <button
                    key={puzzle.id}
                    type="button"
                    className="puzzle-row"
                    onClick={() => onSelectPuzzle(puzzle.id)}
                  >
                    <span className="puzzle-row-goal">
                      <MathText text={puzzle.goal} />
                    </span>
                    <span className="puzzle-row-meta">
                      <span
                        className="puzzle-row-stars"
                        aria-label={best ? `${best} of 3 stars` : "0 of 3 stars"}
                      >
                        {starsText}
                      </span>
                      <span className="puzzle-row-best">
                        {en.chapter.bestMoves(puzzle.par)}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <div className="chapter-cta-wrap">
        <button
          type="button"
          className="chapter-cta-btn btn-primary"
          onClick={ctaAction}
        >
          {ctaLabel}
        </button>
      </div>

      {zoomedTool && (
        <CardZoom
          entry={{ kind: "tool", card: zoomedTool }}
          closeLabel={en.chapter.backButton}
          onClose={handleCloseZoom}
          onOpenBalancing={onOpenBalancing}
        />
      )}
    </main>
  );
}
