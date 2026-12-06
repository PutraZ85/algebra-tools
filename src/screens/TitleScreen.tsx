import type { CSSProperties } from "react";
import { getTool } from "../content/cards";
import { MAP_ENTRIES } from "../content/chapters";
import {
  entryEarnedStars,
  entryMaxStars,
  type Progress,
} from "../game/progress";
import { en } from "../i18n/en";
import { CardIcon, getGroupTheme } from "../ui/CardIcon";

const HERO_FAN_SPECS: readonly { id: string; angle: number; lift: number; z: number }[] = [
  { id: "T09", angle: -20, lift: 18, z: 1 }, // The Scale
  { id: "T11", angle: -10, lift: 6, z: 2 },  // Power Add
  { id: "T18", angle: 0, lift: 0, z: 3 },    // Twin Split (middle on top)
  { id: "T05", angle: 10, lift: 6, z: 2 },   // Ghost Zero
  { id: "T17", angle: 20, lift: 18, z: 1 },  // Square Builder
];

interface TitleScreenProps {
  progress: Progress;
  onPlay: () => void;
  onHowToPlay: () => void;
  onCollection: () => void;
}

export function TitleScreen({
  progress,
  onPlay,
  onHowToPlay,
  onCollection,
}: TitleScreenProps) {
  const totalEarned = MAP_ENTRIES.reduce(
    (sum, entry) => sum + entryEarnedStars(entry, progress),
    0,
  );
  const totalMax = MAP_ENTRIES.reduce(
    (sum, entry) => sum + entryMaxStars(entry),
    0,
  );

  return (
    <div className="title-screen-wrapper">
      <main className="title-screen">
        <div className="title-top-bar">
          <div className="title-stars-pill" aria-label={en.map.starsOf(totalEarned, totalMax)}>
            {en.map.starsOf(totalEarned, totalMax)}
          </div>
        </div>

        <div className="title-hero-fan" aria-hidden="true">
          {HERO_FAN_SPECS.map((spec) => {
            const tool = getTool(spec.id);
            if (!tool) return null;
            const theme = getGroupTheme(tool.group);
            const style = {
              "--card-frame": theme.frame,
              "--card-tint": theme.tint,
              "--hero-rot": `${spec.angle}deg`,
              "--hero-y": `${spec.lift}px`,
              "--hero-z": spec.z,
            } as CSSProperties;

            return (
              <div key={tool.id} className="title-fan-card" style={style}>
                <span className="title-fan-icon-circle">
                  <CardIcon id={tool.id} size={22} color={theme.ink} />
                </span>
                <span className="title-fan-name">{tool.name}</span>
              </div>
            );
          })}
        </div>

        <header className="title-hero-copy">
          <h1 className="title-heading">{en.title}</h1>
          <p className="title-subtitle">{en.subtitle}</p>
        </header>

        <div className="title-actions">
          <button type="button" className="play-button btn-primary" onClick={onPlay}>
            {en.playButton}
          </button>
          <div className="title-secondary-row">
            <button type="button" className="howto-button" onClick={onHowToPlay}>
              {en.howToPlayButton}
            </button>
            <button type="button" className="gallery-button" onClick={onCollection}>
              {en.cardGalleryButton}
            </button>
          </div>
        </div>

        <footer className="credit-line">{en.credit}</footer>
      </main>
    </div>
  );
}
