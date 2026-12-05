import { useEffect, useRef, useState } from "react";
import { BALANCING } from "../content/balancing";
import { FAKES, type FakeCard } from "../content/cards";
import { en } from "../i18n/en";
import { GameCard } from "./GameCard";
import { FitTexLine, MathText } from "./MathText";
import { Modal } from "./Modal";

const FAKE_BY_ID = new Map<string, FakeCard>(FAKES.map((f) => [f.id, f]));

interface BalancingViewProps {
  onClose: () => void;
}

export function BalancingView({ onClose }: BalancingViewProps) {
  const [mistakeId, setMistakeId] = useState<string | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    closeBtnRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && mistakeId === null) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      if (previouslyFocused && typeof previouslyFocused.focus === "function") {
        previouslyFocused.focus();
      }
    };
  }, [onClose, mistakeId]);

  const activeMistake = mistakeId ? FAKE_BY_ID.get(mistakeId) : undefined;

  return (
    <div
      className="balancing-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={BALANCING.title}
    >
      <div className="balancing-container">
        <header className="balancing-header">
          <h1 className="balancing-heading">{BALANCING.title}</h1>
          <button
            ref={closeBtnRef}
            type="button"
            className="back-button balancing-close-btn"
            onClick={onClose}
          >
            {en.balancing.closeButton}
          </button>
        </header>

        <p className="balancing-intro">
          <MathText text={BALANCING.intro} />
        </p>

        <section className="balancing-section">
          <h2 className="balancing-section-heading">
            <MathText text={BALANCING.example.goal} />
          </h2>

          <div className="balancing-columns">
            <article className="balancing-column">
              <h3 className="balancing-column-title">
                <MathText text={BALANCING.example.equality.title} />
              </h3>
              <ol className="balancing-steps">
                {BALANCING.example.equality.steps.map((step, idx) => (
                  <li key={idx} className="balancing-step">
                    <FitTexLine tex={step.tex} className="balancing-step-tex" />
                    <span className="balancing-step-note">
                      <MathText text={step.note} />
                    </span>
                  </li>
                ))}
              </ol>
            </article>

            <article className="balancing-column">
              <h3 className="balancing-column-title">
                <MathText text={BALANCING.example.moving.title} />
              </h3>
              <ol className="balancing-steps">
                {BALANCING.example.moving.steps.map((step, idx) => (
                  <li key={idx} className="balancing-step">
                    <FitTexLine tex={step.tex} className="balancing-step-tex" />
                    <span className="balancing-step-note">
                      <MathText text={step.note} />
                    </span>
                  </li>
                ))}
              </ol>
            </article>
          </div>

          <p className="balancing-same">
            <MathText text={BALANCING.example.same} />
          </p>
        </section>

        <section className="balancing-section">
          <h2 className="balancing-section-heading">{en.balancing.worksHeading}</h2>
          <ul className="balancing-works-list">
            {BALANCING.works.map((line, idx) => (
              <li key={idx}>
                <MathText text={line} />
              </li>
            ))}
          </ul>
        </section>

        <section className="balancing-section">
          <h2 className="balancing-section-heading">{en.balancing.breaksHeading}</h2>
          <div className="balancing-breaks-list">
            {BALANCING.breaks.map((br) => (
              <article key={br.id} className="balancing-break-card">
                <h3 className="balancing-break-title">
                  <MathText text={br.title} />
                </h3>

                <div className="balancing-wrong-box">
                  <span className="mistake-rule-strike">
                    <FitTexLine tex={br.wrong.tex} className="balancing-wrong-tex" />
                    <span className="mistake-strike-line" aria-hidden="true" />
                  </span>
                  <span className="balancing-wrong-note">
                    <MathText text={br.wrong.note} />
                  </span>
                </div>

                <div className="balancing-right-box">
                  <ol className="balancing-steps">
                    {br.right.map((step, idx) => (
                      <li key={idx} className="balancing-step">
                        <FitTexLine tex={step.tex} className="balancing-step-tex" />
                        <span className="balancing-step-note">
                          <MathText text={step.note} />
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>

                {br.mistake && (
                  <button
                    type="button"
                    className="balancing-mistake-btn"
                    onClick={() => setMistakeId(br.mistake ?? null)}
                  >
                    {en.balancing.seeMistakeButton}
                  </button>
                )}
              </article>
            ))}
          </div>
        </section>

        <p className="balancing-closing">
          <MathText text={BALANCING.closing} />
        </p>

        <div className="balancing-footer">
          <button
            type="button"
            className="modal-close-btn modal-close-btn--primary balancing-footer-close"
            onClick={onClose}
          >
            {en.balancing.closeButton}
          </button>
        </div>
      </div>

      {activeMistake && (
        <Modal
          title={activeMistake.name}
          onClose={() => setMistakeId(null)}
        >
          <div className="inspect-modal-content">
            <GameCard kind="fake" card={activeMistake} />
            <button
              type="button"
              className="modal-close-btn"
              onClick={() => setMistakeId(null)}
            >
              {en.balancing.closeButton}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
