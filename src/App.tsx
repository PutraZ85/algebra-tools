import { useState } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";
import { PUZZLES } from "./content/puzzles";
import { TUTORIAL_COACH, TUTORIAL_PUZZLE } from "./content/tutorial";
import { en } from "./i18n/en";
import { GalleryScreen } from "./screens/GalleryScreen";
import { HowToPlayScreen } from "./screens/HowToPlayScreen";
import { PlayScreen } from "./screens/PlayScreen";
import { PuzzleListScreen } from "./screens/PuzzleListScreen";

type Screen =
  | { kind: "title" }
  | { kind: "howToPlay" }
  | { kind: "gallery" }
  | { kind: "list" }
  | { kind: "play"; puzzleId: string }
  | { kind: "tutorial"; returnTo: "howToPlay" | "list" };

const SAMPLE_TEX = "a(b+c) = ab + ac";

export function App() {
  const [screen, setScreen] = useState<Screen>({ kind: "title" });

  if (screen.kind === "gallery") {
    return <GalleryScreen onBack={() => setScreen({ kind: "title" })} />;
  }

  if (screen.kind === "howToPlay") {
    return (
      <HowToPlayScreen
        onBack={() => setScreen({ kind: "title" })}
        onStartTutorial={() =>
          setScreen({ kind: "tutorial", returnTo: "howToPlay" })
        }
      />
    );
  }

  if (screen.kind === "list") {
    return (
      <PuzzleListScreen
        onBack={() => setScreen({ kind: "title" })}
        onSelectPuzzle={(puzzleId) => setScreen({ kind: "play", puzzleId })}
        onStartTutorial={() =>
          setScreen({ kind: "tutorial", returnTo: "list" })
        }
      />
    );
  }

  if (screen.kind === "tutorial") {
    return (
      <PlayScreen
        key={TUTORIAL_PUZZLE.id}
        puzzle={TUTORIAL_PUZZLE}
        coach={TUTORIAL_COACH}
        hasNext={false}
        onBackToList={() => setScreen({ kind: screen.returnTo })}
        onNextPuzzle={() => {}}
        onStartPuzzles={() => setScreen({ kind: "list" })}
      />
    );
  }

  if (screen.kind === "play") {
    const idx = PUZZLES.findIndex((p) => p.id === screen.puzzleId);
    const puzzle = idx >= 0 ? PUZZLES[idx] : PUZZLES[0];
    const hasNext = idx >= 0 && idx < PUZZLES.length - 1;
    const nextPuzzle = hasNext ? PUZZLES[idx + 1] : undefined;

    return (
      <PlayScreen
        key={puzzle.id}
        puzzle={puzzle}
        hasNext={hasNext}
        onBackToList={() => setScreen({ kind: "list" })}
        onNextPuzzle={() => {
          if (nextPuzzle) {
            setScreen({ kind: "play", puzzleId: nextPuzzle.id });
          }
        }}
      />
    );
  }

  const sampleHtml = katex.renderToString(SAMPLE_TEX, {
    throwOnError: true,
    displayMode: false,
  });

  return (
    <div className="title-screen-wrapper">
      <main className="title-screen">
        <header>
          <h1 className="title-heading">{en.title}</h1>
          <p className="title-subtitle">{en.subtitle}</p>
        </header>

        <section className="sample-card" aria-label={en.sampleLabel}>
          <div dangerouslySetInnerHTML={{ __html: sampleHtml }} />
        </section>

        <div className="title-actions">
          <button
            type="button"
            className="play-button"
            onClick={() => setScreen({ kind: "list" })}
          >
            {en.playButton}
          </button>
          <button
            type="button"
            className="howto-button"
            onClick={() => setScreen({ kind: "howToPlay" })}
          >
            {en.howToPlayButton}
          </button>
          <button
            type="button"
            className="gallery-button"
            onClick={() => setScreen({ kind: "gallery" })}
          >
            {en.cardGalleryButton}
          </button>
        </div>

        <footer className="credit-line">{en.credit}</footer>
      </main>
    </div>
  );
}

export default App;
