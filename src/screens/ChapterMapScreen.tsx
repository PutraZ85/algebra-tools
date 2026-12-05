import { MAP_ENTRIES, type MapEntry } from "../content/chapters";
import {
  chapterEarnedStars,
  chapterMaxStars,
  isEntryComplete,
  isEntryUnlocked,
  type Progress,
} from "../game/progress";
import { en } from "../i18n/en";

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
  return (
    <main className="map-screen">
      <header className="map-header">
        <button type="button" className="back-button" onClick={onBack}>
          {en.map.backButton}
        </button>
        <div className="map-title-group">
          <h1 className="map-heading">{en.map.title}</h1>
          <p className="map-hint">{en.map.tidyHint}</p>
        </div>
      </header>

      <button
        type="button"
        className="list-tutorial-btn"
        onClick={onStartTutorial}
      >
        {en.map.tutorialPrompt}
      </button>

      <div className="map-list">
        {MAP_ENTRIES.map((entry, index) => {
          const unlocked = isEntryUnlocked(MAP_ENTRIES, index, progress);
          const complete = isEntryComplete(entry, progress);
          const statusLabel = !unlocked
            ? en.map.statusLocked
            : complete
              ? en.map.statusDone
              : en.map.statusOpen;
          const statusClass = !unlocked
            ? "map-status--locked"
            : complete
              ? "map-status--done"
              : "map-status--open";

          return (
            <button
              key={entry.id}
              type="button"
              className={`map-entry${entry.kind === "mixed" ? " map-entry--mixed" : ""}`}
              disabled={!unlocked}
              onClick={() => onSelectEntry(entry)}
            >
              <span className="map-entry-main">
                <span className="map-entry-title">{entry.title}</span>
                {entry.kind === "chapter" && (
                  <span className="map-entry-stars">
                    {en.map.starsOf(
                      chapterEarnedStars(entry, progress),
                      chapterMaxStars(entry),
                    )}
                  </span>
                )}
              </span>
              <span className={`map-status ${statusClass}`}>{statusLabel}</span>
            </button>
          );
        })}
      </div>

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
