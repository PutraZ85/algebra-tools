import { en } from "../i18n/en";

interface HowToPlayScreenProps {
  onBack: () => void;
  onStartTutorial: () => void;
}

export function HowToPlayScreen({ onBack, onStartTutorial }: HowToPlayScreenProps) {
  return (
    <main className="howto-screen">
      <header className="howto-header">
        <button type="button" className="back-button" onClick={onBack}>
          {en.howToPlay.backButton}
        </button>
        <h1 className="howto-heading">{en.howToPlay.title}</h1>
      </header>

      <section className="howto-grid" aria-label={en.howToPlay.title}>
        {en.howToPlay.panels.map((panel) => (
          <article key={panel.title} className="howto-panel">
            <h2 className="howto-panel-title">{panel.title}</h2>
            <p className="howto-panel-body">{panel.body}</p>
          </article>
        ))}
      </section>

      <div className="howto-actions">
        <button
          type="button"
          className="howto-tutorial-btn"
          onClick={onStartTutorial}
        >
          {en.howToPlay.tryTutorialButton}
        </button>
      </div>
    </main>
  );
}
