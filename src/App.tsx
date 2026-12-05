import { useState, type ReactNode } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";
import {
  MAP_ENTRIES,
  getChapter,
  type MapEntry,
  type MixedEntry,
} from "./content/chapters";
import { PUZZLES } from "./content/puzzles";
import { TUTORIALS } from "./content/tutorial";
import {
  loadProgress,
  markMixedDone,
  markWarmupDone,
  recordStars,
  saveProgress,
  setUnlockAll,
  type Progress,
  type StarRating,
} from "./game/progress";
import { createMixedRound, createWarmupRound } from "./game/warmup";
import { en } from "./i18n/en";
import { ChapterMapScreen } from "./screens/ChapterMapScreen";
import { ChapterScreen } from "./screens/ChapterScreen";
import { GalleryScreen } from "./screens/GalleryScreen";
import { HowToPlayScreen } from "./screens/HowToPlayScreen";
import { PlayScreen } from "./screens/PlayScreen";
import { WarmupScreen } from "./screens/WarmupScreen";
import { BalancingView } from "./ui/BalancingView";

type Screen =
  | { kind: "title" }
  | { kind: "howToPlay" }
  | { kind: "gallery" }
  | { kind: "map" }
  | { kind: "chapter"; chapterId: string }
  | { kind: "warmup"; chapterId: string; runKey: number }
  | { kind: "mixed"; mixedId: string; runKey: number }
  | { kind: "play"; chapterId: string; puzzleId: string }
  | { kind: "tutorial"; index: number; returnTo: "howToPlay" | "map" };

const SAMPLE_TEX = "a(b+c) = ab + ac";
const PUZZLE_BY_ID = new Map(PUZZLES.map((p) => [p.id, p]));
const MIXED_BY_ID = new Map<string, MixedEntry>(
  MAP_ENTRIES.filter((e): e is MixedEntry => e.kind === "mixed").map((m) => [m.id, m]),
);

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
            const nextKey = roundCounter + 1;
            setRoundCounter(nextKey);
            setScreen({ kind: "mixed", mixedId: entry.id, runKey: nextKey });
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
            setScreen({ kind: "play", chapterId: chapter.id, puzzleId })
          }
          onOpenBalancing={() => setShowBalancing(true)}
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
  } else if (screen.kind === "mixed") {
    const mixed = MIXED_BY_ID.get(screen.mixedId);
    if (mixed) {
      screenElement = (
        <WarmupScreen
          key={`mixed-${mixed.id}-${screen.runKey}`}
          title={mixed.title}
          initialRound={() => createMixedRound(mixed, MAP_ENTRIES)}
          backLabel={en.warmup.backToMapButton}
          onBack={() => setScreen({ kind: "map" })}
          onComplete={() =>
            updateProgress((prev) => markMixedDone(prev, mixed.id))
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
    const chapter = getChapter(screen.chapterId);
    const puzzle = PUZZLE_BY_ID.get(screen.puzzleId) ?? PUZZLES[0];
    const chapterPuzzles = chapter?.puzzles ?? [];
    const idx = chapterPuzzles.indexOf(puzzle.id);
    const hasNext = idx >= 0 && idx < chapterPuzzles.length - 1;
    const nextPuzzleId = hasNext ? chapterPuzzles[idx + 1] : undefined;

    screenElement = (
      <PlayScreen
        key={`${screen.chapterId}-${puzzle.id}`}
        puzzle={puzzle}
        hasNext={hasNext}
        onBackToList={() =>
          chapter
            ? setScreen({ kind: "chapter", chapterId: chapter.id })
            : setScreen({ kind: "map" })
        }
        onNextPuzzle={() => {
          if (chapter && nextPuzzleId) {
            setScreen({
              kind: "play",
              chapterId: chapter.id,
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
