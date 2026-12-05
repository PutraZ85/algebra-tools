import { useEffect, useMemo, useReducer, useRef, useState } from "react";
import { FAKES, getTool, type FakeCard, type ToolCard } from "../content/cards";
import {
  calculate,
  cancelChoice,
  choose,
  newGame,
  playCard,
  undo,
  type GameEvent,
  type GameState,
} from "../engine/game";
import type { Puzzle } from "../engine/types";
import { en } from "../i18n/en";
import { GameCard } from "../ui/GameCard";
import { MathText, RuleLines, Tex, FitTexLine } from "../ui/MathText";
import { Modal } from "../ui/Modal";
import { ToolMiniCard } from "../ui/ToolMiniCard";

const FAKE_BY_ID = new Map<string, FakeCard>(FAKES.map((f) => [f.id, f]));

type HandCard =
  | { kind: "tool"; card: ToolCard }
  | { kind: "fake"; card: FakeCard };

function getCardEntry(cardId: string): HandCard | undefined {
  const tool = getTool(cardId);
  if (tool) return { kind: "tool", card: tool };
  const fake = FAKE_BY_ID.get(cardId);
  if (fake) return { kind: "fake", card: fake };
  return undefined;
}

function getCardLabel(cardId: string): string {
  if (cardId === "CALC") return en.play.calculateButton;
  const entry = getCardEntry(cardId);
  return entry ? entry.card.name : cardId;
}

function getCardWithFormalLabel(cardId: string): string {
  if (cardId === "CALC") return en.play.calculateButton;
  const entry = getCardEntry(cardId);
  if (!entry) return cardId;
  if (entry.kind === "tool") {
    return `${entry.card.name} (${entry.card.formalEn})`;
  }
  return entry.card.name;
}

interface TrailEntry {
  from: string;
  card: string;
}

interface FakeModalData {
  fakeId: string;
  trapNode?: string;
}

interface PlayReducerState {
  engine: GameState;
  trail: TrailEntry[];
  feedback: string;
  feedbackCue: string;
  highlightTick: number;
  fakeModal: FakeModalData | null;
  solvedStars: 1 | 2 | 3 | null;
}

type PlayAction =
  | { type: "playCard"; cardId: string }
  | { type: "choose"; toNodeId: string }
  | { type: "cancelChoice" }
  | { type: "calculate" }
  | { type: "undo" }
  | { type: "dismissFake" }
  | { type: "reset" };

function initState(puzzle: Puzzle): PlayReducerState {
  return {
    engine: newGame(puzzle).state,
    trail: [],
    feedback: "",
    feedbackCue: "",
    highlightTick: 0,
    fakeModal: null,
    solvedStars: null,
  };
}

function applyEvents(
  prev: PlayReducerState,
  nextEngine: GameState,
  events: GameEvent[],
): PlayReducerState {
  let trail = prev.trail;
  let feedback = prev.feedback;
  let feedbackCue = prev.feedbackCue;
  let highlightTick = prev.highlightTick;
  let fakeModal = prev.fakeModal;
  let solvedStars = prev.solvedStars;

  for (const ev of events) {
    switch (ev.kind) {
      case "moved":
        trail = [...trail, { from: ev.from, card: ev.card }];
        feedback = en.play.movedBy(getCardLabel(ev.card));
        feedbackCue = "";
        highlightTick += 1;
        break;
      case "noEffect":
        feedback = en.play.noEffect(getCardWithFormalLabel(ev.card));
        feedbackCue = getTool(ev.card)?.useWhen ?? "";
        break;
      case "noCalc":
        feedback = en.play.noCalc;
        feedbackCue = "";
        break;
      case "fake":
        fakeModal = { fakeId: ev.fakeId, trapNode: ev.trapNode };
        feedback = `${getCardLabel(ev.fakeId)}: ${en.card.fakeStamp} (${en.play.fakePenalty})`;
        feedbackCue = "";
        break;
      case "undone":
        trail = trail.slice(0, -1);
        feedback = en.play.undoButton;
        feedbackCue = "";
        break;
      case "solved":
        solvedStars = ev.stars;
        feedback = en.play.solvedTitle;
        feedbackCue = "";
        break;
      case "choose":
        feedback = en.play.chooseTitle(getCardLabel(ev.card));
        feedbackCue = "";
        break;
      case "rejected":
        break;
    }
  }

  return {
    engine: nextEngine,
    trail,
    feedback,
    feedbackCue,
    highlightTick,
    fakeModal,
    solvedStars,
  };
}

function createReducer(puzzle: Puzzle) {
  return function reducer(state: PlayReducerState, action: PlayAction): PlayReducerState {
    switch (action.type) {
      case "playCard": {
        const step = playCard(puzzle, state.engine, action.cardId);
        return applyEvents(state, step.state, step.events);
      }
      case "choose": {
        const step = choose(puzzle, state.engine, action.toNodeId);
        return applyEvents(state, step.state, step.events);
      }
      case "cancelChoice": {
        const step = cancelChoice(state.engine);
        return { ...state, engine: step.state, feedback: "", feedbackCue: "" };
      }
      case "calculate": {
        const step = calculate(puzzle, state.engine);
        return applyEvents(state, step.state, step.events);
      }
      case "undo": {
        const step = undo(state.engine);
        return applyEvents(state, step.state, step.events);
      }
      case "dismissFake":
        return { ...state, fakeModal: null };
      case "reset":
        return initState(puzzle);
    }
  };
}

interface PlayScreenProps {
  puzzle: Puzzle;
  hasNext: boolean;
  coach?: Record<string, string>;
  tutorialHeader?: string;
  onBackToList: () => void;
  onNextPuzzle: () => void;
  onStartPuzzles?: () => void;
  onSolved?: (stars: 1 | 2 | 3) => void;
}

export function PlayScreen({
  puzzle,
  hasNext,
  coach,
  tutorialHeader,
  onBackToList,
  onNextPuzzle,
  onStartPuzzles,
  onSolved,
}: PlayScreenProps) {
  const reducer = useMemo(() => createReducer(puzzle), [puzzle]);
  const [state, dispatch] = useReducer(reducer, puzzle, initState);
  const [inspectCardId, setInspectCardId] = useState<string | null>(null);
  const reportedSolveRef = useRef(false);

  useEffect(() => {
    if (state.engine.solved && state.solvedStars && !reportedSolveRef.current) {
      reportedSolveRef.current = true;
      onSolved?.(state.solvedStars);
    } else if (!state.engine.solved) {
      reportedSolveRef.current = false;
    }
  }, [state.engine.solved, state.solvedStars, onSolved]);

  const nodeById = useMemo(
    () => new Map(puzzle.nodes.map((n) => [n.id, n])),
    [puzzle.nodes],
  );

  const sortedHand = useMemo(() => {
    const entries: HandCard[] = [];
    for (const id of puzzle.hand) {
      const entry = getCardEntry(id);
      if (entry) entries.push(entry);
    }
    return entries.sort((a, b) => a.card.name.localeCompare(b.card.name));
  }, [puzzle.hand]);

  const currentNode = nodeById.get(state.engine.node);
  const visibleTrail = state.trail.slice(-3);
  const collapsedCount = Math.max(0, state.trail.length - 3);

  const inspectEntry = inspectCardId ? getCardEntry(inspectCardId) : undefined;
  const activeFake = state.fakeModal ? FAKE_BY_ID.get(state.fakeModal.fakeId) : undefined;
  const fakeTrapNode =
    state.fakeModal?.trapNode ? nodeById.get(state.fakeModal.trapNode) : undefined;

  const starCount = state.solvedStars ?? 1;
  const starsDisplay = "★".repeat(starCount) + "☆".repeat(3 - starCount);
  const currentCoachText = coach?.[state.engine.node];
  const isTutorial = Boolean(coach);

  return (
    <main className="play-screen">
      <header className="play-top">
        <div className="play-top-row">
          <button type="button" className="back-button" onClick={onBackToList}>
            {en.play.backButton}
          </button>
          <div className="play-counter">
            {en.play.movesBest(state.engine.strokes, puzzle.par)}
          </div>
        </div>
        {tutorialHeader && (
          <div className="play-tutorial-header">{tutorialHeader}</div>
        )}
        <div className="play-goal">
          <MathText text={puzzle.goal} />
        </div>
      </header>

      <section className="play-stage">
        {state.trail.length > 0 && (
          <div className="step-trail" aria-label={en.play.yourRouteLabel}>
            {collapsedCount > 0 && (
              <div className="step-trail-collapsed">
                {en.play.earlierSteps(collapsedCount)}
              </div>
            )}
            {visibleTrail.map((entry, idx) => {
              const fromNode = nodeById.get(entry.from);
              return (
                <div key={`${entry.from}-${idx}`} className="step-trail-item">
                  {fromNode && <Tex tex={fromNode.tex} className="step-trail-expr" />}
                  <span className="step-trail-card">{getCardWithFormalLabel(entry.card)}</span>
                </div>
              );
            })}
          </div>
        )}

        <div
          key={state.highlightTick}
          className={`current-expr-card${state.highlightTick > 0 ? " is-highlighted" : ""}`}
        >
          {currentNode && <FitTexLine tex={currentNode.tex} className="current-expr-tex" />}
        </div>

        <div className="play-feedback" role="status" aria-live="polite">
          {state.feedback && <div>{state.feedback}</div>}
          {state.feedbackCue && (
            <div className="play-feedback-cue">
              <strong>{en.play.lookForPrefix}</strong>
              <MathText text={state.feedbackCue} />
            </div>
          )}
        </div>
      </section>

      {state.engine.solved ? (
        <section className="solved-panel" aria-label={en.play.solvedTitle}>
          <h2 className="solved-heading">{en.play.solvedTitle}</h2>
          <div className="solved-stars" aria-label={`${starCount} of 3 stars`}>
            {starsDisplay}
          </div>
          <div className="solved-score">
            {en.play.movesBest(state.engine.strokes, puzzle.par)}
          </div>
          {state.engine.strokes === puzzle.par && (
            <p className="solved-shortcut">{en.play.foundShortcut}</p>
          )}

          {isTutorial && currentCoachText && (
            <div className="coach-box" aria-label={en.play.coachLabel}>
              <MathText text={currentCoachText} />
            </div>
          )}

          <div className="solved-route">
            <div className="solved-route-label">{en.play.yourRouteLabel}</div>
            <ol className="solved-route-list">
              {state.trail.map((entry, idx) => (
                <li key={`${entry.from}-${idx}`}>{getCardWithFormalLabel(entry.card)}</li>
              ))}
            </ol>
          </div>

          <div className="solved-actions">
            <button
              type="button"
              className="solved-btn solved-btn--secondary"
              onClick={() => dispatch({ type: "reset" })}
            >
              {en.play.retryButton}
            </button>
            {isTutorial ? (
              hasNext ? (
                <>
                  <button
                    type="button"
                    className="solved-btn solved-btn--primary"
                    onClick={onNextPuzzle}
                  >
                    {en.play.nextTutorialButton}
                  </button>
                  <button
                    type="button"
                    className="solved-btn solved-btn--secondary"
                    onClick={onBackToList}
                  >
                    {en.play.backButton}
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className="solved-btn solved-btn--primary"
                    onClick={onStartPuzzles ?? onBackToList}
                  >
                    {en.play.startChapter1Button}
                  </button>
                  <button
                    type="button"
                    className="solved-btn solved-btn--secondary"
                    onClick={onBackToList}
                  >
                    {en.play.backButton}
                  </button>
                </>
              )
            ) : hasNext ? (
              <>
                <button
                  type="button"
                  className="solved-btn solved-btn--primary"
                  onClick={onNextPuzzle}
                >
                  {en.play.nextPuzzleButton}
                </button>
                <button
                  type="button"
                  className="solved-btn solved-btn--secondary"
                  onClick={onBackToList}
                >
                  {en.play.backToChapterButton}
                </button>
              </>
            ) : (
              <button
                type="button"
                className="solved-btn solved-btn--primary"
                onClick={onBackToList}
              >
                {en.play.backToChapterButton}
              </button>
            )}
          </div>
        </section>
      ) : (
        <section className="play-controls">
          {currentCoachText && (
            <div className="coach-box" aria-label={en.play.coachLabel}>
              <MathText text={currentCoachText} />
            </div>
          )}
          <div className="hand-grid">
            {sortedHand.map((entry) =>
              entry.kind === "tool" ? (
                <ToolMiniCard
                  key={entry.card.id}
                  tool={entry.card}
                  showLets
                  onClick={() => dispatch({ type: "playCard", cardId: entry.card.id })}
                  onInfo={() => setInspectCardId(entry.card.id)}
                  infoLabel={en.play.cardInfoLabel(entry.card.name)}
                  infoShort={en.play.cardInfoShort}
                />
              ) : (
                <div key={entry.card.id} className="mini-card">
                  <button
                    type="button"
                    className="mini-card-play"
                    onClick={() => dispatch({ type: "playCard", cardId: entry.card.id })}
                  >
                    <span className="mini-card-name">{entry.card.name}</span>
                    <RuleLines tex={entry.card.rule} className="mini-card-example" />
                  </button>
                  <button
                    type="button"
                    className="mini-card-info"
                    aria-label={en.play.cardInfoLabel(entry.card.name)}
                    onClick={() => setInspectCardId(entry.card.id)}
                  >
                    {en.play.cardInfoShort}
                  </button>
                </div>
              ),
            )}
          </div>

          <div className="action-bar">
            <button
              type="button"
              className="action-btn action-btn--calc"
              onClick={() => dispatch({ type: "calculate" })}
            >
              {en.play.calculateButton}
            </button>
            <button
              type="button"
              className="action-btn action-btn--undo"
              disabled={state.engine.history.length === 0}
              onClick={() => dispatch({ type: "undo" })}
            >
              {en.play.undoButton}
            </button>
          </div>
        </section>
      )}

      {state.engine.pending && (
        <Modal
          title={en.play.chooseTitle(getCardLabel(state.engine.pending.card))}
          onClose={() => dispatch({ type: "cancelChoice" })}
        >
          <h2 className="modal-title">
            {en.play.chooseTitle(getCardLabel(state.engine.pending.card))}
          </h2>
          <div className="choose-options">
            {state.engine.pending.options.map((nodeId) => {
              const optNode = nodeById.get(nodeId);
              return (
                <button
                  key={nodeId}
                  type="button"
                  className="choose-option-btn"
                  onClick={() => dispatch({ type: "choose", toNodeId: nodeId })}
                >
                  {optNode && <FitTexLine tex={optNode.tex} className="choose-option-tex" />}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={() => dispatch({ type: "cancelChoice" })}
          >
            {en.play.cancelButton}
          </button>
        </Modal>
      )}

      {activeFake && (
        <Modal
          title={activeFake.name}
          onClose={() => dispatch({ type: "dismissFake" })}
        >
          <div className="fake-modal-content">
            <div className="fake-modal-top">
              <span className="fake-stamp">{en.card.fakeStamp}</span>
              <span className="fake-penalty-badge">{en.play.fakePenalty}</span>
            </div>
            <h2 className="modal-title">{activeFake.name}</h2>
            <Tex tex={activeFake.rule} className="fake-modal-rule" />

            {fakeTrapNode && (
              <div className="fake-modal-wrong">
                <div className="fake-modal-label">{en.play.wrongResultLabel}</div>
                <Tex tex={fakeTrapNode.tex} className="fake-modal-trap-tex" />
              </div>
            )}

            <div className="fake-counter">
              <MathText text={activeFake.counter} />
            </div>

            <div className="fake-instead">
              <span className="fake-instead-label">{en.card.useInsteadLabel}</span>
              <span className="fake-instead-tools">
                {activeFake.realTools
                  .map((id) => {
                    const tool = getTool(id);
                    if (!tool) throw new Error(`Unknown tool id: ${id}`);
                    return tool.name;
                  })
                  .join(", ")}
              </span>
              <span className="fake-instead-note">
                <MathText text={activeFake.realNote} />
              </span>
            </div>

            <button
              type="button"
              className="modal-close-btn modal-close-btn--primary"
              onClick={() => dispatch({ type: "dismissFake" })}
            >
              {en.play.okButton}
            </button>
          </div>
        </Modal>
      )}

      {inspectEntry && (
        <Modal title={inspectEntry.card.name} onClose={() => setInspectCardId(null)}>
          <div className="inspect-modal-content">
            {inspectEntry.kind === "tool" ? (
              <GameCard kind="tool" card={inspectEntry.card} />
            ) : (
              <GameCard kind="fake" card={inspectEntry.card} />
            )}
            <button
              type="button"
              className="modal-close-btn"
              onClick={() => setInspectCardId(null)}
            >
              {en.play.closeButton}
            </button>
          </div>
        </Modal>
      )}
    </main>
  );
}
