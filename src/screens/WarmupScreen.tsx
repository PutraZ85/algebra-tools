import { useState } from "react";
import { getTool } from "../content/cards";
import { WARMUP_QUESTION } from "../content/chapters";
import { answerWarmup, type WarmupRoundState } from "../game/warmup";
import { en } from "../i18n/en";
import { FitTexLine, MathText, RuleLines } from "../ui/MathText";

interface RevealState {
  chosenId: string;
  answerId: string;
  correct: boolean;
  why: string;
  nextState: WarmupRoundState;
}

interface WarmupScreenProps {
  title: string;
  initialRound: () => WarmupRoundState;
  backLabel: string;
  onBack: () => void;
  onComplete: () => void;
}

export function WarmupScreen({
  title,
  initialRound,
  backLabel,
  onBack,
  onComplete,
}: WarmupScreenProps) {
  const [round, setRound] = useState<WarmupRoundState>(initialRound);
  const [reveal, setReveal] = useState<RevealState | null>(null);

  const handleChoose = (optionId: string) => {
    if (reveal || round.done || round.queue.length === 0) return;
    const res = answerWarmup(round, optionId);
    setReveal({
      chosenId: optionId,
      answerId: res.item.answer,
      correct: res.correct,
      why: res.item.why,
      nextState: res.state,
    });
  };

  const handleNext = () => {
    if (!reveal) return;
    const next = reveal.nextState;
    setRound(next);
    setReveal(null);
    if (next.done) {
      onComplete();
    }
  };

  const current = round.queue[0];

  return (
    <main className="warmup-screen">
      <header className="warmup-header">
        <button type="button" className="back-button" onClick={onBack}>
          {en.warmup.backButton}
        </button>
        <h1 className="warmup-heading">{title}</h1>
      </header>

      {round.done ? (
        <section className="warmup-complete-panel" aria-live="polite">
          <h2 className="solved-heading">{en.warmup.roundCompleteTitle}</h2>
          <p className="warmup-summary">
            {en.warmup.firstTrySummary(round.firstTryCorrect, round.totalItems)}
          </p>
          <button
            type="button"
            className="solved-btn solved-btn--primary warmup-done-btn"
            onClick={onBack}
          >
            {backLabel}
          </button>
        </section>
      ) : (
        current && (
          <>
            <section className="warmup-stage">
              <p className="warmup-question">{WARMUP_QUESTION}</p>
              <div className="current-expr-card">
                <FitTexLine tex={current.item.tex} className="current-expr-tex" />
              </div>

              {reveal && (
                <div
                  className={`warmup-feedback${reveal.correct ? " warmup-feedback--correct" : " warmup-feedback--wrong"}`}
                  role="status"
                  aria-live="polite"
                >
                  <div className="warmup-feedback-title">
                    {reveal.correct ? en.warmup.correctLabel : en.warmup.wrongLabel}
                  </div>
                  <div className="warmup-feedback-why">
                    <MathText text={reveal.why} />
                  </div>
                </div>
              )}
            </section>

            <section className="warmup-controls">
              <div className="hand-grid">
                {current.options.map((optId) => {
                  const tool = getTool(optId);
                  if (!tool) {
                    throw new Error(`Unknown tool id in warm-up option: ${optId}`);
                  }

                  let stateClass = "";
                  if (reveal) {
                    if (optId === reveal.answerId) {
                      stateClass = " warmup-option--correct";
                    } else if (!reveal.correct && optId === reveal.chosenId) {
                      stateClass = " warmup-option--wrong";
                    }
                  }

                  return (
                    <button
                      key={optId}
                      type="button"
                      className={`warmup-option${stateClass}`}
                      disabled={reveal !== null}
                      onClick={() => handleChoose(optId)}
                    >
                      <span className="mini-card-name">{tool.name}</span>
                      <span className="mini-card-formal">{tool.formalEn}</span>
                      <RuleLines tex={tool.example} className="mini-card-example" />
                    </button>
                  );
                })}
              </div>

              {reveal && (
                <button
                  type="button"
                  className="warmup-next-btn"
                  onClick={handleNext}
                >
                  {en.warmup.nextButton}
                </button>
              )}
            </section>
          </>
        )
      )}
    </main>
  );
}
