import { useState } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";
import { en } from "./i18n/en";
import { GalleryScreen } from "./screens/GalleryScreen";

type Screen = "title" | "gallery";

const SAMPLE_TEX = "a(b+c) = ab + ac";

export function App() {
  const [screen, setScreen] = useState<Screen>("title");

  if (screen === "gallery") {
    return <GalleryScreen onBack={() => setScreen("title")} />;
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
          <button type="button" className="play-button" disabled>
            {en.playButton}
          </button>
          <button
            type="button"
            className="gallery-button"
            onClick={() => setScreen("gallery")}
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
