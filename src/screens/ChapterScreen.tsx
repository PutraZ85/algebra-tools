import { getTool, type ToolCard } from "../content/cards";
import type { ChapterEntry } from "../content/chapters";
import { PUZZLES } from "../content/puzzles";
import type { Puzzle } from "../engine/types";
import { isPuzzlesUnlocked, isWarmupDone, type Progress } from "../game/progress";
import { en } from "../i18n/en";
import { GameCard } from "../ui/GameCard";
import { MathText } from "../ui/MathText";

const PUZZLE_BY_ID = new Map<string, Puzzle>(PUZZLES.map((p) => [p.id, p]));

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

  const warmupDone = isWarmupDone(chapter.id, progress);
  const puzzlesUnlocked = isPuzzlesUnlocked(chapter, progress);

  return (
    <main className="chapter-screen">
      <header className="chapter-header">
        <button type="button" className="back-button" onClick={onBack}>
          {en.chapter.backButton}
        </button>
        <div className="chapter-title-group">
          <h1 className="chapter-heading">{chapter.title}</h1>
          <p className="chapter-intro">{chapter.intro}</p>
        </div>
      </header>

      <section className="chapter-step">
        <h2 className="chapter-step-heading">{en.chapter.stepMeet}</h2>
        <div className="chapter-cards-grid">
          {tools.map((tool) =>
            tool.id === "T09" ? (
              <div key={tool.id} className="card-with-extra">
                <GameCard kind="tool" card={tool} />
                <button
                  type="button"
                  className="howto-balancing-btn"
                  onClick={onOpenBalancing}
                >
                  {en.balancing.openButton}
                </button>
              </div>
            ) : (
              <GameCard key={tool.id} kind="tool" card={tool} />
            ),
          )}
        </div>
      </section>

      <section className="chapter-step">
        <h2 className="chapter-step-heading">{en.chapter.stepWarmup}</h2>
        <button
          type="button"
          className="chapter-warmup-btn"
          onClick={onStartWarmup}
        >
          <span>
            {warmupDone ? en.chapter.replayWarmupButton : en.chapter.startWarmupButton}
          </span>
          {warmupDone && (
            <span className="map-status map-status--done">{en.chapter.doneBadge}</span>
          )}
        </button>
      </section>

      <section className="chapter-step">
        <h2 className="chapter-step-heading">{en.chapter.stepPuzzles}</h2>
        {!puzzlesUnlocked && (
          <p className="chapter-locked-note">{en.chapter.puzzlesLockedNote}</p>
        )}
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
                disabled={!puzzlesUnlocked}
                onClick={() => onSelectPuzzle(puzzle.id)}
              >
                <span className="puzzle-row-goal">
                  <MathText text={puzzle.goal} />
                </span>
                <span className="puzzle-row-meta">
                  <span className="puzzle-row-stars" aria-label={best ? `${best} of 3 stars` : "0 of 3 stars"}>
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
