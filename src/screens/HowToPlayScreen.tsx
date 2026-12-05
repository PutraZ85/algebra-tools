import { useState } from "react";
import { getTool } from "../content/cards";
import { WARMUP_QUESTION } from "../content/chapters";
import { HOW_TO_PLAY } from "../content/howtoplay";
import { TUTORIALS } from "../content/tutorial";
import { stars } from "../engine/scoring";
import { shuffle } from "../game/warmup";
import { en } from "../i18n/en";
import { FitTexLine, MathText } from "../ui/MathText";
import { ToolMiniCard } from "../ui/ToolMiniCard";

interface HowToPlayScreenProps {
  onBack: () => void;
  onStartTutorial: (index?: number) => void;
  onOpenBalancing: () => void;
}

export function HowToPlayScreen({
  onBack,
  onStartTutorial,
  onOpenBalancing,
}: HowToPlayScreenProps) {
  const [exampleIdx, setExampleIdx] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);
  const [warmupIdx, setWarmupIdx] = useState(0);
  const [warmupOptions, setWarmupOptions] = useState<string[]>(() =>
    shuffle(HOW_TO_PLAY.warmupExamples[0].options),
  );
  const [warmupChoice, setWarmupChoice] = useState<string | null>(null);

  const example = HOW_TO_PLAY.examples[exampleIdx];
  const step = example.steps[stepIdx];
  const totalSteps = example.steps.length;
  const isLastStep = stepIdx === totalSteps - 1;

  const movesSoFar = example.steps
    .slice(0, stepIdx + 1)
    .filter((s) => s.card !== undefined && s.card !== "CALC").length;

  const stepTool =
    step.card && step.card !== "CALC" ? getTool(step.card) : undefined;
  const earnedStars = isLastStep ? stars(example.best, movesSoFar) : null;
  const starsDisplay = earnedStars
    ? "★".repeat(earnedStars) + "☆".repeat(3 - earnedStars)
    : "";

  const warmupExamples = HOW_TO_PLAY.warmupExamples;
  const warmupExample = warmupExamples[warmupIdx];
  const warmupCorrect = warmupChoice === warmupExample.answer;

  const selectExample = (idx: number) => {
    setExampleIdx(idx);
    setStepIdx(0);
  };

  const handleTryAgain = () => {
    setWarmupChoice(null);
    setWarmupOptions(shuffle(warmupExample.options));
  };

  const handleAnotherQuestion = () => {
    const nextIdx = (warmupIdx + 1) % warmupExamples.length;
    setWarmupIdx(nextIdx);
    setWarmupChoice(null);
    setWarmupOptions(shuffle(warmupExamples[nextIdx].options));
  };

  return (
    <main className="howto-screen">
      <header className="howto-header">
        <button type="button" className="back-button" onClick={onBack}>
          {en.howToPlay.backButton}
        </button>
        <h1 className="howto-heading">{en.howToPlay.title}</h1>
      </header>

      <section className="howto-section">
        <p className="howto-intro">
          <MathText text={HOW_TO_PLAY.intro} />
        </p>
      </section>

      <section className="howto-section">
        <h2 className="howto-section-heading">{en.howToPlay.flowHeading}</h2>
        <div className="howto-flow-list">
          {HOW_TO_PLAY.flow.map((item) => (
            <article key={item.title} className="howto-panel">
              <h3 className="howto-panel-title">
                <MathText text={item.title} />
              </h3>
              <p className="howto-panel-body">
                <MathText text={item.text} />
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="howto-section">
        <h2 className="howto-section-heading">{en.howToPlay.examplesHeading}</h2>

        <div
          className="howto-example-tabs"
          role="tablist"
          aria-label={en.howToPlay.examplesHeading}
        >
          {HOW_TO_PLAY.examples.map((ex, idx) => (
            <button
              key={ex.id}
              type="button"
              role="tab"
              aria-selected={idx === exampleIdx}
              className={`howto-example-tab${idx === exampleIdx ? " is-active" : ""}`}
              onClick={() => selectExample(idx)}
            >
              {idx + 1}
            </button>
          ))}
        </div>

        <div className="howto-stepper">
          <div className="howto-stepper-head">
            <h3 className="howto-example-title">
              <MathText text={example.title} />
            </h3>
            <div className="howto-stepper-meta">
              <span className="howto-example-goal">
                <MathText text={example.goal} />
              </span>
              <span className="play-counter">
                {en.play.movesBest(movesSoFar, example.best)}
              </span>
            </div>
          </div>

          <div className="current-expr-card">
            <FitTexLine tex={step.tex} className="current-expr-tex" />
          </div>

          {step.card === "CALC" && (
            <div className="howto-step-action">
              <span className="action-btn action-btn--calc howto-calc-pill">
                {en.play.calculateButton}
              </span>
            </div>
          )}

          {stepTool && (
            <div className="howto-step-action">
              <ToolMiniCard tool={stepTool} className="howto-step-card" />
            </div>
          )}

          {step.effect === "noCalc" && (
            <div className="play-feedback" role="status">
              <div>{en.play.noCalc}</div>
            </div>
          )}

          {step.effect === "noEffect" && stepTool && (
            <div className="play-feedback" role="status">
              <div>
                {en.play.noEffect(`${stepTool.name} · ${stepTool.formalEn}`)}
              </div>
              <div className="play-feedback-cue">
                <strong>{en.play.lookForPrefix}</strong>
                <MathText text={stepTool.useWhen} />
              </div>
            </div>
          )}

          <p className="howto-step-note">
            <MathText text={step.note} />
          </p>

          {earnedStars !== null && (
            <div
              className="solved-stars howto-stepper-stars"
              aria-label={`${earnedStars} of 3 stars`}
            >
              {starsDisplay}
            </div>
          )}

          <div className="howto-stepper-nav">
            <button
              type="button"
              className="howto-nav-btn"
              disabled={stepIdx === 0}
              onClick={() => setStepIdx((prev) => Math.max(0, prev - 1))}
            >
              {en.howToPlay.stepBackButton}
            </button>
            <span className="howto-step-counter">
              {en.howToPlay.stepCounter(stepIdx + 1, totalSteps)}
            </span>
            <button
              type="button"
              className="howto-nav-btn howto-nav-btn--primary"
              disabled={isLastStep}
              onClick={() =>
                setStepIdx((prev) => Math.min(totalSteps - 1, prev + 1))
              }
            >
              {en.howToPlay.stepNextButton}
            </button>
          </div>
        </div>
      </section>

      <section className="howto-section">
        <h2 className="howto-section-heading">{en.howToPlay.warmupHeading}</h2>
        <div className="howto-warmup-box">
          <div className="howto-warmup-counter">
            {en.howToPlay.questionCounter(warmupIdx + 1, warmupExamples.length)}
          </div>
          <p className="warmup-question">{WARMUP_QUESTION}</p>
          <div className="current-expr-card">
            <FitTexLine tex={warmupExample.tex} className="current-expr-tex" />
          </div>

          <div className="hand-grid">
            {warmupOptions.map((optId) => {
              const tool = getTool(optId);
              if (!tool) {
                throw new Error(`Unknown tool id in howtoplay warmup: ${optId}`);
              }

              let stateClass = "";
              if (warmupChoice !== null) {
                if (optId === warmupExample.answer) {
                  stateClass = "warmup-option--correct";
                } else if (!warmupCorrect && optId === warmupChoice) {
                  stateClass = "warmup-option--wrong";
                }
              }

              return (
                <ToolMiniCard
                  key={optId}
                  tool={tool}
                  className={stateClass}
                  disabled={warmupChoice !== null}
                  onClick={() => setWarmupChoice(optId)}
                />
              );
            })}
          </div>

          {warmupChoice !== null && (
            <>
              <div
                className={`warmup-feedback${warmupCorrect ? " warmup-feedback--correct" : " warmup-feedback--wrong"}`}
                role="status"
                aria-live="polite"
              >
                <div className="warmup-feedback-title">
                  {warmupCorrect ? en.warmup.correctLabel : en.warmup.wrongLabel}
                </div>
                <div className="warmup-feedback-why">
                  <MathText text={warmupExample.why} />
                </div>
              </div>
              <div className="howto-warmup-actions">
                <button
                  type="button"
                  className="howto-try-again-btn"
                  onClick={handleTryAgain}
                >
                  {en.howToPlay.tryAgainButton}
                </button>
                <button
                  type="button"
                  className="howto-another-btn"
                  onClick={handleAnotherQuestion}
                >
                  {en.howToPlay.anotherQuestionButton}
                </button>
              </div>
            </>
          )}
        </div>
      </section>

      <section className="howto-section">
        <h2 className="howto-section-heading">{en.howToPlay.scoringHeading}</h2>
        <ul className="howto-scoring-list">
          {HOW_TO_PLAY.scoring.map((line, idx) => (
            <li key={idx}>
              <MathText text={line} />
            </li>
          ))}
        </ul>
      </section>

      <section className="howto-section">
        <button
          type="button"
          className="howto-balancing-btn"
          onClick={onOpenBalancing}
        >
          {en.balancing.openButton}
        </button>
      </section>

      <section className="howto-section">
        <h2 className="howto-section-heading">{en.howToPlay.readyHeading}</h2>
        <div className="howto-actions">
          <button
            type="button"
            className="howto-tutorial-btn"
            onClick={() => onStartTutorial(0)}
          >
            {en.howToPlay.tryTutorialButton}
          </button>
        </div>

        <div className="howto-tutorial-list">
          {TUTORIALS.map((tut, idx) => (
            <button
              key={tut.id}
              type="button"
              className="howto-tutorial-item"
              onClick={() => onStartTutorial(idx)}
            >
              <span className="howto-tutorial-num">{idx + 1}.</span>
              <span className="howto-tutorial-title">{tut.title}</span>
            </button>
          ))}
        </div>
      </section>

      <div className="howto-footer-actions">
        <button type="button" className="back-button howto-footer-back" onClick={onBack}>
          {en.howToPlay.backButton}
        </button>
      </div>
    </main>
  );
}
