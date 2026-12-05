import { useState } from "react";
import { FAKES, TOOLS } from "../content/cards";
import { en } from "../i18n/en";
import { GameCard } from "../ui/GameCard";

type GalleryTab = "tools" | "fakes";

interface GalleryScreenProps {
  onBack: () => void;
  onOpenBalancing: () => void;
}

export function GalleryScreen({ onBack, onOpenBalancing }: GalleryScreenProps) {
  const [activeTab, setActiveTab] = useState<GalleryTab>("tools");

  return (
    <main className="gallery-screen">
      <header className="gallery-header">
        <button type="button" className="back-button" onClick={onBack}>
          {en.gallery.backButton}
        </button>
        <div className="gallery-title-group">
          <h1 className="gallery-heading">{en.gallery.title}</h1>
          <p className="gallery-hint">{en.gallery.hint}</p>
        </div>
      </header>

      <div className="gallery-tabs" role="tablist" aria-label={en.gallery.title}>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "tools"}
          className={`gallery-tab${activeTab === "tools" ? " is-active" : ""}`}
          onClick={() => setActiveTab("tools")}
        >
          {en.gallery.toolCardsTab} ({TOOLS.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "fakes"}
          className={`gallery-tab${activeTab === "fakes" ? " is-active" : ""}`}
          onClick={() => setActiveTab("fakes")}
        >
          {en.gallery.fakeCardsTab} ({FAKES.length})
        </button>
      </div>

      <section className="gallery-grid" aria-live="polite">
        {activeTab === "tools"
          ? TOOLS.map((tool) =>
              tool.id === "T09" ? (
                <div key={tool.id} className="card-with-extra">
                  <GameCard kind="tool" card={tool} />
                  <button
                    type="button"
                    className="howto-balancing-btn"
                    onClick={onOpenBalancing}
                  >
                    {en.balancing.openButton}
                  </button>
                </div>
              ) : (
                <GameCard key={tool.id} kind="tool" card={tool} />
              ),
            )
          : FAKES.map((fake) => <GameCard key={fake.id} kind="fake" card={fake} />)}
      </section>
    </main>
  );
}
