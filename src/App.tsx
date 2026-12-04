import katex from "katex";
import "katex/dist/katex.min.css";
import { en } from "./i18n/en";

const SAMPLE_TEX = "a(b+c) = ab + ac";

export function App() {
  const sampleHtml = katex.renderToString(SAMPLE_TEX, {
    throwOnError: true,
    displayMode: false,
  });

  return (
    <main className="title-screen">
      <header>
        <h1 className="title-heading">{en.title}</h1>
        <p className="title-subtitle">{en.subtitle}</p>
      </header>

      <section className="sample-card" aria-label={en.sampleLabel}>
        <div dangerouslySetInnerHTML={{ __html: sampleHtml }} />
      </section>

      <button type="button" className="play-button" disabled>
        {en.playButton}
      </button>

      <footer className="credit-line">{en.credit}</footer>
    </main>
  );
}

export default App;
