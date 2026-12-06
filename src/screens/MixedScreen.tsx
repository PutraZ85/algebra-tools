import type { MixedEntry } from "../content/chapters";
import { PUZZLES } from "../content/puzzles";
import type { Puzzle } from "../engine/types";
import {
  entryEarnedStars,
  entryMaxStars,
  type Progress,
} from "../game/progress";
import { en } from "../i18n/en";
import { MathText } from "../ui/MathText";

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

interface MixedScreenProps {
  mixed: MixedEntry;
  progress: Progress;
  onBack: () => void;
  onSelectPuzzle: (puzzleId: string) => void;
}

export function MixedScreen({
  mixed,
  progress,
  onBack,
  onSelectPuzzle,
}: MixedScreenProps) {
  const puzzles: Puzzle[] = mixed.puzzles.map((id) => {
    const puzzle = PUZZLE_BY_ID.get(id);
    if (!puzzle) throw new Error(`Unknown puzzle id in mixed round ${mixed.id}: ${id}`);
    return puzzle;
  });

  const earnedStars = entryEarnedStars(mixed, progress);
  const maxStars = entryMaxStars(mixed);
  const solvedCount = puzzles.filter(
    (p) => progress.bestStars[p.id] !== undefined,
  ).length;
  const firstUnsolvedIdx = puzzles.findIndex(
    (p) => progress.bestStars[p.id] === undefined,
  );
  const allSolved = firstUnsolvedIdx < 0;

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
            {en.map.arenaStatus(puzzles.length)}
          </span>
          <h1 className="chapter-heading">{mixed.title}</h1>
        </div>
      </header>

      <p className="chapter-intro">
        <MathText text={mixed.intro} />
      </p>

      <div className="mixed-progress-row">
        <span
          className={`stage-badge ${allSolved ? "stage-badge--done" : "stage-badge--current"}`}
          aria-hidden="true"
        >
          {allSolved ? "✓" : mixed.id}
        </span>
        <span className="stage-copy">
          <span className="stage-title">{en.chapter.stagePuzzlesTitle}</span>
          <span className="stage-status">
            {en.chapter.puzzlesProgress(
              earnedStars,
              maxStars,
              solvedCount,
              puzzles.length,
            )}
          </span>
        </span>
      </div>

      <section className="chapter-step" aria-label={en.chapter.stagePuzzlesTitle}>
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
      </section>

      <div className="chapter-cta-wrap">
        <button
          type="button"
          className="chapter-cta-btn btn-primary"
          onClick={() => {
            if (allSolved) {
              onBack();
            } else {
              onSelectPuzzle(puzzles[firstUnsolvedIdx].id);
            }
          }}
        >
          {allSolved
            ? en.chapter.backToMapButton
            : en.chapter.continuePuzzleButton(
                firstUnsolvedIdx + 1,
                puzzles.length,
              )}
        </button>
      </div>
    </main>
  );
}
