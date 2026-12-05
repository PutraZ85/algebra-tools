import { useState, type ReactNode } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";
import { getChapter, getMixed, type MapEntry } from "./content/chapters";
import { PUZZLES } from "./content/puzzles";
import { TUTORIALS } from "./content/tutorial";
import {
  loadProgress,
  markWarmupDone,
  recordStars,
  saveProgress,
  setUnlockAll,
  type Progress,
  type StarRating,
} from "./game/progress";
import { createWarmupRound } from "./game/warmup";
import { en } from "./i18n/en";
import { ChapterMapScreen } from "./screens/ChapterMapScreen";
import { ChapterScreen } from "./screens/ChapterScreen";
import { GalleryScreen } from "./screens/GalleryScreen";
import { HowToPlayScreen } from "./screens/HowToPlayScreen";
import { MixedScreen } from "./screens/MixedScreen";
import { PlayScreen } from "./screens/PlayScreen";
import { WarmupScreen } from "./screens/WarmupScreen";
import { BalancingView } from "./ui/BalancingView";

type Screen =
  | { kind: "title" }
  | { kind: "howToPlay" }
  | { kind: "gallery" }
  | { kind: "map" }
  | { kind: "chapter"; chapterId: string }
  | { kind: "mixed"; mixedId: string }
  | { kind: "warmup"; chapterId: string; runKey: number }
  | { kind: "play"; entryId: string; puzzleId: string }
  | { kind: "tutorial"; index: number; returnTo: "howToPlay" | "map" };

const SAMPLE_TEX = "a(b+c) = ab + ac";
const PUZZLE_BY_ID = new Map(PUZZLES.map((p) => [p.id, p]));

export function App() {
  const [screen, setScreen] = useState<Screen>({ kind: "title" });
  const [progress, setProgress] = useState<Progress>(() => loadProgress());
  const [roundCounter, setRoundCounter] = useState(0);
  const [showBalancing, setShowBalancing] = useState(false);

  const updateProgress = (updater: (prev: Progress) => Progress) => {
    setProgress((prev) => {
      const next = updater(prev);
      saveProgress(next);
      return next;
    });
  };

  let screenElement: ReactNode = null;

  if (screen.kind === "gallery") {
    screenElement = (
      <GalleryScreen
        onBack={() => setScreen({ kind: "title" })}
        onOpenBalancing={() => setShowBalancing(true)}
      />
    );
  } else if (screen.kind === "howToPlay") {
    screenElement = (
      <HowToPlayScreen
        onBack={() => setScreen({ kind: "title" })}
        onStartTutorial={(index = 0) =>
          setScreen({ kind: "tutorial", index, returnTo: "howToPlay" })
        }
        onOpenBalancing={() => setShowBalancing(true)}
      />
    );
  } else if (screen.kind === "map") {
    screenElement = (
      <ChapterMapScreen
        progress={progress}
        onBack={() => setScreen({ kind: "title" })}
        onStartTutorial={() =>
          setScreen({ kind: "tutorial", index: 0, returnTo: "map" })
        }
        onSelectEntry={(entry: MapEntry) => {
          if (entry.kind === "chapter") {
            setScreen({ kind: "chapter", chapterId: entry.id });
          } else {
            setScreen({ kind: "mixed", mixedId: entry.id });
          }
        }}
        onToggleUnlockAll={(next) =>
          updateProgress((prev) => setUnlockAll(prev, next))
        }
      />
    );
  } else if (screen.kind === "chapter") {
    const chapter = getChapter(screen.chapterId);
    if (chapter) {
      screenElement = (
        <ChapterScreen
          chapter={chapter}
          progress={progress}
          onBack={() => setScreen({ kind: "map" })}
          onStartWarmup={() => {
            const nextKey = roundCounter + 1;
            setRoundCounter(nextKey);
            setScreen({ kind: "warmup", chapterId: chapter.id, runKey: nextKey });
          }}
          onSelectPuzzle={(puzzleId) =>
            setScreen({ kind: "play", entryId: chapter.id, puzzleId })
          }
          onOpenBalancing={() => setShowBalancing(true)}
        />
      );
    }
  } else if (screen.kind === "mixed") {
    const mixed = getMixed(screen.mixedId);
    if (mixed) {
      screenElement = (
        <MixedScreen
          mixed={mixed}
          progress={progress}
          onBack={() => setScreen({ kind: "map" })}
          onSelectPuzzle={(puzzleId) =>
            setScreen({ kind: "play", entryId: mixed.id, puzzleId })
          }
        />
      );
    }
  } else if (screen.kind === "warmup") {
    const chapter = getChapter(screen.chapterId);
    if (chapter) {
      screenElement = (
        <WarmupScreen
          key={`warmup-${chapter.id}-${screen.runKey}`}
          title={chapter.title}
          initialRound={() => createWarmupRound(chapter.warmups)}
          backLabel={en.warmup.backToChapterButton}
          onBack={() => setScreen({ kind: "chapter", chapterId: chapter.id })}
          onComplete={() =>
            updateProgress((prev) => markWarmupDone(prev, chapter.id))
          }
        />
      );
    }
  } else if (screen.kind === "tutorial") {
    const tut = TUTORIALS[screen.index] ?? TUTORIALS[0];
    const hasNext = screen.index < TUTORIALS.length - 1;
    screenElement = (
      <PlayScreen
        key={tut.id}
        puzzle={tut.puzzle}
        coach={tut.coach}
        tutorialHeader={en.play.tutorialHeader(
          screen.index + 1,
          TUTORIALS.length,
          tut.title,
        )}
        hasNext={hasNext}
        onBackToList={() => setScreen({ kind: screen.returnTo })}
        onNextPuzzle={() => {
          if (hasNext) {
            setScreen({
              kind: "tutorial",
              index: screen.index + 1,
              returnTo: screen.returnTo,
            });
          }
        }}
        onStartPuzzles={() => setScreen({ kind: "map" })}
        onOpenBalancing={() => setShowBalancing(true)}
      />
    );
  } else if (screen.kind === "play") {
    const chapter = getChapter(screen.entryId);
    const mixed = getMixed(screen.entryId);
    const entry = chapter ?? mixed;
    const puzzle = PUZZLE_BY_ID.get(screen.puzzleId) ?? PUZZLES[0];
    const entryPuzzles = entry?.puzzles ?? [];
    const idx = entryPuzzles.indexOf(puzzle.id);
    const hasNext = idx >= 0 && idx < entryPuzzles.length - 1;
    const nextPuzzleId = hasNext ? entryPuzzles[idx + 1] : undefined;

    screenElement = (
      <PlayScreen
        key={`${screen.entryId}-${puzzle.id}`}
        puzzle={puzzle}
        hasNext={hasNext}
        backToGroupLabel={
          mixed ? en.play.backToRoundButton : en.play.backToChapterButton
        }
        onBackToList={() => {
          if (chapter) {
            setScreen({ kind: "chapter", chapterId: chapter.id });
          } else if (mixed) {
            setScreen({ kind: "mixed", mixedId: mixed.id });
          } else {
            setScreen({ kind: "map" });
          }
        }}
        onNextPuzzle={() => {
          if (entry && nextPuzzleId) {
            setScreen({
              kind: "play",
              entryId: entry.id,
              puzzleId: nextPuzzleId,
            });
          }
        }}
        onSolved={(earnedStars: StarRating) =>
          updateProgress((prev) => recordStars(prev, puzzle.id, earnedStars))
        }
        onOpenBalancing={() => setShowBalancing(true)}
      />
    );
  } else {
    const sampleHtml = katex.renderToString(SAMPLE_TEX, {
      throwOnError: true,
      displayMode: false,
    });

    screenElement = (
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
              onClick={() => setScreen({ kind: "map" })}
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

  return (
    <>
      {screenElement}
      {showBalancing && (
        <BalancingView onClose={() => setShowBalancing(false)} />
      )}
    </>
  );
}

export default App;
