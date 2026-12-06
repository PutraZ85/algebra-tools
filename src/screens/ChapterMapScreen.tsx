import { useEffect, useMemo, useRef } from "react";
import { MAP_ENTRIES, type MapEntry } from "../content/chapters";
import {
  entryEarnedStars,
  entryMaxStars,
  isEntryComplete,
  isEntryUnlocked,
  type Progress,
} from "../game/progress";
import { en } from "../i18n/en";

const ROW_HEIGHT = 112;
const LEFT_X = 24;
const RIGHT_X = 76;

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

function PadlockIcon() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="5" y="11" width="14" height="10" rx="2.5" />
      <path d="M8 11V7.5a4 4 0 0 1 8 0V11" />
    </svg>
  );
}

function buildWindingPath(count: number): string {
  if (count <= 0) return "";
  const pts = Array.from({ length: count }, (_, i) => ({
    x: i % 2 === 0 ? LEFT_X : RIGHT_X,
    y: (i + 0.5) * ROW_HEIGHT,
  }));
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < pts.length; i++) {
    const prev = pts[i - 1];
    const curr = pts[i];
    const cy1 = prev.y + ROW_HEIGHT * 0.55;
    const cy2 = curr.y - ROW_HEIGHT * 0.55;
    d += ` C ${prev.x} ${cy1}, ${curr.x} ${cy2}, ${curr.x} ${curr.y}`;
  }
  return d;
}

interface ChapterMapScreenProps {
  progress: Progress;
  onBack: () => void;
  onStartTutorial: () => void;
  onSelectEntry: (entry: MapEntry) => void;
  onToggleUnlockAll: (next: boolean) => void;
}

export function ChapterMapScreen({
  progress,
  onBack,
  onStartTutorial,
  onSelectEntry,
  onToggleUnlockAll,
}: ChapterMapScreenProps) {
  const openStopRef = useRef<HTMLButtonElement | null>(null);

  const totalEarned = useMemo(
    () =>
      MAP_ENTRIES.reduce(
        (sum, entry) => sum + entryEarnedStars(entry, progress),
        0,
      ),
    [progress],
  );
  const totalMax = useMemo(
    () => MAP_ENTRIES.reduce((sum, entry) => sum + entryMaxStars(entry), 0),
    [],
  );

  const openIndex = useMemo(() => {
    for (let i = 0; i < MAP_ENTRIES.length; i++) {
      if (
        isEntryUnlocked(MAP_ENTRIES, i, progress) &&
        !isEntryComplete(MAP_ENTRIES[i], progress)
      ) {
        return i;
      }
    }
    return -1;
  }, [progress]);

  const chapterNumbers = useMemo(() => {
    const map = new Map<string, number>();
    let n = 0;
    for (const entry of MAP_ENTRIES) {
      if (entry.kind === "chapter") {
        n += 1;
        map.set(entry.id, n);
      }
    }
    return map;
  }, []);

  const svgHeight = MAP_ENTRIES.length * ROW_HEIGHT;
  const pathD = useMemo(() => buildWindingPath(MAP_ENTRIES.length), []);

  useEffect(() => {
    if (openStopRef.current && typeof openStopRef.current.scrollIntoView === "function") {
      openStopRef.current.scrollIntoView({ block: "center" });
    }
  }, []);

  return (
    <main className="map-screen">
      <header className="map-top-bar">
        <button
          type="button"
          className="play-back-circle"
          aria-label={en.map.backButton}
          onClick={onBack}
        >
          <BackChevron />
        </button>
        <h1 className="map-heading">{en.map.title}</h1>
        <div
          className="title-stars-pill map-stars-pill"
          aria-label={en.map.starsOf(totalEarned, totalMax)}
        >
          {en.map.starsOf(totalEarned, totalMax)}
        </div>
      </header>

      <button
        type="button"
        className="list-tutorial-btn"
        onClick={onStartTutorial}
      >
        {en.map.tutorialPrompt}
      </button>

      <section
        className="map-path-wrap"
        style={{ height: `${svgHeight}px` }}
        aria-label={en.map.title}
      >
        <svg
          className="map-path-svg"
          viewBox={`0 0 100 ${svgHeight}`}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d={pathD}
            fill="none"
            stroke="var(--line)"
            strokeWidth="4"
            strokeDasharray="2 10"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        {MAP_ENTRIES.map((entry, index) => {
          const unlocked = isEntryUnlocked(MAP_ENTRIES, index, progress);
          const complete = isEntryComplete(entry, progress);
          const isCurrentOpen = index === openIndex;
          const isLeft = index % 2 === 0;
          const earned = entryEarnedStars(entry, progress);
          const max = entryMaxStars(entry);

          const stopStateClass = !unlocked
            ? "map-stop--locked"
            : complete
              ? "map-stop--done"
              : isCurrentOpen
                ? "map-stop--open"
                : "map-stop--available";

          const stopLabel =
            entry.kind === "mixed"
              ? entry.id
              : String(chapterNumbers.get(entry.id) ?? index + 1);

          const statusText = !unlocked
            ? en.map.statusLocked
            : earned > 0
              ? en.map.starsOf(earned, max)
              : entry.kind === "mixed"
                ? en.map.arenaStatus(entry.puzzles.length)
                : en.map.statusOpen;

          const statusToneClass = !unlocked
            ? "map-stop-status--locked"
            : earned > 0
              ? "map-stop-status--stars"
              : "map-stop-status--open";

          return (
            <div
              key={entry.id}
              className={`map-stop-row ${isLeft ? "map-stop-row--left" : "map-stop-row--right"}`}
              style={{ height: `${ROW_HEIGHT}px` }}
            >
              <button
                ref={isCurrentOpen ? openStopRef : undefined}
                type="button"
                className={`map-stop-btn ${entry.kind === "mixed" ? "map-stop-btn--arena" : "map-stop-btn--chapter"} ${stopStateClass}`}
                disabled={!unlocked}
                aria-label={`${entry.title}, ${statusText}`}
                onClick={() => onSelectEntry(entry)}
              >
                {!unlocked ? <PadlockIcon /> : <span>{stopLabel}</span>}
              </button>

              <div className="map-stop-copy">
                <div className="map-stop-title">{entry.title}</div>
                <div className={`map-stop-status ${statusToneClass}`}>
                  {statusText}
                </div>
              </div>
            </div>
          );
        })}
      </section>

      <footer className="map-footer">
        <button
          type="button"
          role="switch"
          aria-checked={progress.unlockAll}
          className={`unlock-toggle${progress.unlockAll ? " is-on" : ""}`}
          onClick={() => onToggleUnlockAll(!progress.unlockAll)}
        >
          <span className="unlock-toggle-label">{en.map.unlockAllLabel}</span>
          <span className="unlock-toggle-track" aria-hidden="true">
            <span className="unlock-toggle-thumb" />
          </span>
        </button>
      </footer>
    </main>
  );
}
