import { PUZZLES } from "../content/puzzles";
import type { Puzzle } from "../engine/types";
import { en } from "../i18n/en";
import { MathText } from "../ui/MathText";

interface PuzzleListScreenProps {
  onBack: () => void;
  onSelectPuzzle: (puzzleId: string) => void;
  onStartTutorial: () => void;
}

const TIERS: readonly { tier: 1 | 2 | 3; label: string }[] = [
  { tier: 1, label: en.list.tier1 },
  { tier: 2, label: en.list.tier2 },
  { tier: 3, label: en.list.tier3 },
];

export function PuzzleListScreen({
  onBack,
  onSelectPuzzle,
  onStartTutorial,
}: PuzzleListScreenProps) {
  const grouped = TIERS.map(({ tier, label }) => ({
    tier,
    label,
    puzzles: PUZZLES.filter((p: Puzzle) => p.tier === tier),
  })).filter((group) => group.puzzles.length > 0);

  return (
    <main className="list-screen">
      <header className="list-header">
        <button type="button" className="back-button" onClick={onBack}>
          {en.list.backButton}
        </button>
        <div className="list-title-group">
          <h1 className="list-heading">{en.list.title}</h1>
          <p className="list-subtitle">{en.list.subtitle}</p>
          <p className="list-subtitle">{en.list.calcHint}</p>
        </div>
      </header>

      <button
        type="button"
        className="list-tutorial-btn"
        onClick={onStartTutorial}
      >
        {en.list.tutorialPrompt}
      </button>

      <div className="tier-sections">
        {grouped.map((group) => (
          <section key={group.tier} className="tier-section">
            <h2 className="tier-heading">{group.label}</h2>
            <div className="puzzle-list">
              {group.puzzles.map((puzzle) => (
                <button
                  key={puzzle.id}
                  type="button"
                  className="puzzle-row"
                  onClick={() => onSelectPuzzle(puzzle.id)}
                >
                  <span className="puzzle-row-goal">
                    <MathText text={puzzle.goal} />
                  </span>
                  <span className="puzzle-row-best">{en.list.bestMoves(puzzle.par)}</span>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
