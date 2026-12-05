import type { MixedEntry } from "../content/chapters";
import { PUZZLES } from "../content/puzzles";
import type { Puzzle } from "../engine/types";
import type { Progress } from "../game/progress";
import { en } from "../i18n/en";
import { MathText } from "../ui/MathText";

const PUZZLE_BY_ID = new Map<string, Puzzle>(PUZZLES.map((p) => [p.id, p]));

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

  return (
    <main className="chapter-screen">
      <header className="chapter-header">
        <button type="button" className="back-button" onClick={onBack}>
          {en.chapter.backButton}
        </button>
        <div className="chapter-title-group">
          <h1 className="chapter-heading">{mixed.title}</h1>
          <p className="chapter-intro">
            <MathText text={mixed.intro} />
          </p>
        </div>
      </header>

      <section className="chapter-step">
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
    </main>
  );
}
