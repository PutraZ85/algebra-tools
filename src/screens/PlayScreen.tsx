import {
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { FAKES, getTool, type FakeCard, type ToolCard } from "../content/cards";
import { MAP_ENTRIES } from "../content/chapters";
import { TUTORIALS } from "../content/tutorial";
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
import { CardIcon, getGroupTheme } from "../ui/CardIcon";
import { GameCard } from "../ui/GameCard";
import { FitTexLine, MathText, RuleLines, Tex } from "../ui/MathText";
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
    return `${entry.card.name} · ${entry.card.formalEn}`;
  }
  return entry.card.name;
}

interface TrailEntry {
  from: string;
  to: string;
  card: string;
}

function findMoveSay(puzzle: Puzzle, entry: TrailEntry): string {
  const match = puzzle.moves.find(
    (m) => m.from === entry.from && m.to === entry.to && m.card === entry.card,
  );
  return match?.say ?? "";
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
  let fakeModal = prev.fakeModal;
  let solvedStars = prev.solvedStars;

  for (const ev of events) {
    switch (ev.kind) {
      case "moved":
        trail = [...trail, { from: ev.from, to: ev.to, card: ev.card }];
        feedback = en.play.movedBy(getCardLabel(ev.card));
        feedbackCue = "";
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

function SweepIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="sweep-icon"
    >
      <path d="M19 3L11 11" />
      <path d="M9 9l6 6" />
      <path d="M8.5 11.5L3 17l4 4 5.5-5.5" />
      <path d="M5.5 18.5L8 16" />
    </svg>
  );
}

interface PlayScreenProps {
  puzzle: Puzzle;
  hasNext: boolean;
  coach?: Record<string, string>;
  tutorialHeader?: string;
  backToGroupLabel?: string;
  onBackToList: () => void;
  onNextPuzzle: () => void;
  onStartPuzzles?: () => void;
  onSolved?: (stars: 1 | 2 | 3) => void;
  onOpenBalancing?: () => void;
}

export function PlayScreen({
  puzzle,
  hasNext,
  coach,
  tutorialHeader,
  backToGroupLabel = en.play.backToChapterButton,
  onBackToList,
  onNextPuzzle,
  onStartPuzzles,
  onSolved,
  onOpenBalancing,
}: PlayScreenProps) {
  const isTutorial = Boolean(coach);
  const reducer = useMemo(() => createReducer(puzzle), [puzzle]);
  const [state, dispatch] = useReducer(reducer, puzzle, initState);
  const [pulledCardId, setPulledCardId] = useState<string | null>(null);
  const [showWorking, setShowWorking] = useState<boolean>(() => isTutorial);
  const [activeStep, setActiveStep] = useState<TrailEntry | null>(null);
  const [trailExpanded, setTrailExpanded] = useState(false);
  const reportedSolveRef = useRef(false);
  const routeStripRef = useRef<HTMLDivElement>(null);
  const handBtnRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const playZoomBtnRef = useRef<HTMLButtonElement>(null);
  const returnFocusIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (state.engine.solved && state.solvedStars && !reportedSolveRef.current) {
      reportedSolveRef.current = true;
      onSolved?.(state.solvedStars);
    } else if (!state.engine.solved) {
      reportedSolveRef.current = false;
    }
  }, [state.engine.solved, state.solvedStars, onSolved]);

  const headerInfo = useMemo(() => {
    if (tutorialHeader || isTutorial) {
      const tutIdx = TUTORIALS.findIndex((t) => t.puzzle.id === puzzle.id);
      if (tutIdx >= 0) {
        return {
          kicker: TUTORIALS[tutIdx].title,
          title: en.play.tutorialOf(tutIdx + 1, TUTORIALS.length),
        };
      }
      return {
        kicker: "",
        title: tutorialHeader ?? puzzle.id,
      };
    }

    const entry = MAP_ENTRIES.find((e) => e.puzzles.includes(puzzle.id));
    if (entry) {
      const idx = entry.puzzles.indexOf(puzzle.id);
      return {
        kicker: entry.title,
        title: en.play.puzzleOf(idx + 1, entry.puzzles.length),
      };
    }
    return { kicker: "", title: puzzle.id };
  }, [isTutorial, puzzle.id, tutorialHeader]);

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

  const routeCards = useMemo(
    () => state.trail.filter((entry) => entry.card !== "CALC"),
    [state.trail],
  );

  useEffect(() => {
    const el = routeStripRef.current;
    if (el) {
      el.scrollLeft = el.scrollWidth;
    }
  }, [routeCards.length]);

  const currentNode = nodeById.get(state.engine.node);
  const collapsedCount = trailExpanded ? 0 : Math.max(0, state.trail.length - 3);
  const visibleTrail = trailExpanded ? state.trail : state.trail.slice(-3);

  const pulledEntry =
    pulledCardId && !state.engine.solved ? getCardEntry(pulledCardId) : undefined;
  const activeFake = state.fakeModal ? FAKE_BY_ID.get(state.fakeModal.fakeId) : undefined;
  const fakeTrapNode =
    state.fakeModal?.trapNode ? nodeById.get(state.fakeModal.trapNode) : undefined;

  const starCount = state.solvedStars ?? 1;
  const starsDisplay = "★".repeat(starCount) + "☆".repeat(3 - starCount);
  const currentCoachText = coach?.[state.engine.node];

  const activeStepFrom = activeStep ? nodeById.get(activeStep.from) : undefined;
  const activeStepTo = activeStep ? nodeById.get(activeStep.to) : undefined;
  const activeStepTool =
    activeStep && activeStep.card !== "CALC" ? getTool(activeStep.card) : undefined;
  const activeStepSay = activeStep ? findMoveSay(puzzle, activeStep) : "";

  const handlePullCard = (cardId: string) => {
    returnFocusIdRef.current = cardId;
    setPulledCardId(cardId);
  };

  const handleReturnToHand = () => {
    setPulledCardId(null);
  };

  const handlePlayPulled = () => {
    if (!pulledCardId) return;
    const cardId = pulledCardId;
    returnFocusIdRef.current = null;
    setPulledCardId(null);
    dispatch({ type: "playCard", cardId });
  };

  useEffect(() => {
    if (pulledCardId && !state.engine.solved) {
      playZoomBtnRef.current?.focus();
      const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === "Escape") {
          event.preventDefault();
          setPulledCardId(null);
        }
      };
      window.addEventListener("keydown", onKeyDown);
      return () => window.removeEventListener("keydown", onKeyDown);
    }

    const focusId = returnFocusIdRef.current;
    if (focusId) {
      returnFocusIdRef.current = null;
      handBtnRefs.current.get(focusId)?.focus();
    }
  }, [pulledCardId, state.engine.solved]);

  const handleCalculate = () => {
    returnFocusIdRef.current = null;
    setPulledCardId(null);
    dispatch({ type: "calculate" });
  };

  const handleUndo = () => {
    returnFocusIdRef.current = null;
    setPulledCardId(null);
    dispatch({ type: "undo" });
  };

  const handleReset = () => {
    returnFocusIdRef.current = null;
    setPulledCardId(null);
    setTrailExpanded(false);
    setShowWorking(isTutorial);
    setActiveStep(null);
    dispatch({ type: "reset" });
  };

  return (
    <main className="play-screen">
      <header className="play-table-header">
        <button
          type="button"
          className="play-back-circle"
          aria-label={en.play.backButton}
          onClick={onBackToList}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>

        <div className="play-header-titles">
          {headerInfo.kicker && (
            <span className="play-header-kicker">{headerInfo.kicker}</span>
          )}
          <h1 className="play-header-title">{headerInfo.title}</h1>
        </div>

        <div className="play-counter-pill">
          <span>{en.play.movesPrefix} </span>
          <strong className="play-counter-accent">{state.engine.strokes}</strong>
          <span> {en.play.bestSuffix(puzzle.par)}</span>
        </div>
      </header>

      <div className="play-goal">
        <MathText text={puzzle.goal} />
      </div>

      <section className="play-route-section" aria-label={en.play.yourRouteLabel}>
        <div className="play-route-label">{en.play.yourRouteLabel}</div>
        <div ref={routeStripRef} className="play-route-strip">
          {routeCards.map((entry, idx) => {
            const tool = getTool(entry.card);
            const theme = getGroupTheme(tool ? tool.group : "mistake");
            const cardVars = {
              "--card-frame": theme.frame,
              "--card-tint": theme.tint,
              "--card-group-ink": theme.ink,
            } as CSSProperties;

            return (
              <div key={`${entry.from}-${entry.to}-${idx}`} className="route-item">
                {idx > 0 && (
                  <span className="route-arrow" aria-hidden="true">
                    →
                  </span>
                )}
                <button
                  type="button"
                  className="route-card"
                  style={cardVars}
                  onClick={() => setActiveStep(entry)}
                >
                  <span className="route-card-badge">{idx + 1}</span>
                  <span className="route-card-icon-circle">
                    <CardIcon
                      id={tool ? tool.id : "MISTAKE"}
                      size={18}
                      color={theme.ink}
                    />
                  </span>
                  <span className="route-card-name">{getCardLabel(entry.card)}</span>
                </button>
              </div>
            );
          })}

          {!state.engine.solved && (
            <div className="route-item">
              {routeCards.length > 0 && (
                <span className="route-arrow" aria-hidden="true">
                  →
                </span>
              )}
              <div className="route-next-slot" aria-hidden="true">
                {en.play.nextCardSlot}
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="play-table-center">
        <div className="play-field">
          {currentNode && (
            <FitTexLine tex={currentNode.tex} className="play-field-tex" />
          )}
        </div>

        {!state.engine.solved && currentCoachText && (
          <div className="coach-box" aria-label={en.play.coachLabel}>
            <MathText text={currentCoachText} />
          </div>
        )}

        {(state.feedback || state.feedbackCue) && !state.engine.solved && (
          <div className="play-feedback" role="status" aria-live="polite">
            {state.feedback && <div>{state.feedback}</div>}
            {state.feedbackCue && (
              <div className="play-feedback-cue">
                <strong>{en.play.lookForPrefix}</strong>
                <MathText text={state.feedbackCue} />
              </div>
            )}
          </div>
        )}

        <div className="play-working-section">
          <button
            type="button"
            className="working-toggle-btn"
            aria-expanded={showWorking}
            onClick={() => setShowWorking((open) => !open)}
          >
            <span>{showWorking ? en.play.hideWorking : en.play.showWorking}</span>
            <span className="working-toggle-chevron" aria-hidden="true">
              {showWorking ? "▴" : "▾"}
            </span>
          </button>

          {showWorking &&
            (state.trail.length === 0 ? (
              <div className="step-trail step-trail--empty">
                {en.play.workingEmpty}
              </div>
            ) : (
              <div className="step-trail" aria-label={en.play.yourRouteLabel}>
                {collapsedCount > 0 && (
                  <button
                    type="button"
                    className="step-earlier-btn"
                    onClick={() => setTrailExpanded(true)}
                  >
                    {en.play.earlierSteps(collapsedCount)}
                  </button>
                )}
                {visibleTrail.map((entry, idx) => {
                  const fromNode = nodeById.get(entry.from);
                  const say = findMoveSay(puzzle, entry);
                  return (
                    <div
                      key={`${entry.from}-${entry.to}-${idx}`}
                      className="step-trail-block"
                    >
                      {fromNode && (
                        <div className="step-trail-expr-row">
                          <FitTexLine tex={fromNode.tex} className="step-trail-expr" />
                        </div>
                      )}
                      <button
                        type="button"
                        className="step-arrow-btn"
                        onClick={() => setActiveStep(entry)}
                      >
                        <span className="step-arrow-text">
                          ↓ <strong>{getCardLabel(entry.card)}:</strong>{" "}
                          {say && <MathText text={say} />}
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>
            ))}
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
              {state.trail.map((entry, idx) => {
                const say = findMoveSay(puzzle, entry);
                return (
                  <li
                    key={`${entry.from}-${entry.to}-${idx}`}
                    className="solved-route-item"
                  >
                    <div className="solved-route-card">
                      {getCardWithFormalLabel(entry.card)}
                    </div>
                    {say && (
                      <div className="solved-route-say">
                        <MathText text={say} />
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>

          <div className="solved-actions">
            <button
              type="button"
              className="solved-btn solved-btn--secondary"
              onClick={handleReset}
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
                  {backToGroupLabel}
                </button>
              </>
            ) : (
              <button
                type="button"
                className="solved-btn solved-btn--primary"
                onClick={onBackToList}
              >
                {backToGroupLabel}
              </button>
            )}
          </div>
        </section>
      ) : (
        <section className="play-controls">
          <div className="hand-fan" data-count={sortedHand.length}>
            {sortedHand.map((entry, idx) => {
              const total = sortedHand.length;
              const mid = (total - 1) / 2;
              const offset = idx - mid;
              const fanStyle = {
                "--fan-rot": `${(offset * 2.4).toFixed(2)}deg`,
                "--fan-y": `${Math.round(offset * offset * 1.8)}px`,
                "--fan-z": idx + 1,
              } as CSSProperties;
              const isPulled = pulledCardId === entry.card.id;

              if (isPulled) {
                return (
                  <div
                    key={entry.card.id}
                    className="hand-card-slot"
                    style={fanStyle}
                    aria-hidden="true"
                  />
                );
              }

              const setBtnRef = (el: HTMLButtonElement | null) => {
                if (el) {
                  handBtnRefs.current.set(entry.card.id, el);
                } else {
                  handBtnRefs.current.delete(entry.card.id);
                }
              };

              if (entry.kind === "tool") {
                return (
                  <ToolMiniCard
                    key={entry.card.id}
                    tool={entry.card}
                    variant="hand"
                    buttonRef={setBtnRef}
                    style={fanStyle}
                    onClick={() => handlePullCard(entry.card.id)}
                  />
                );
              }

              const mistakeTheme = getGroupTheme("mistake");
              const fakeStyle = {
                "--card-frame": mistakeTheme.frame,
                "--card-tint": mistakeTheme.tint,
                "--card-group-ink": mistakeTheme.ink,
                ...fanStyle,
              } as CSSProperties;

              return (
                <div
                  key={entry.card.id}
                  className="hand-card"
                  style={fakeStyle}
                >
                  <button
                    ref={setBtnRef}
                    type="button"
                    className="hand-card-play"
                    onClick={() => handlePullCard(entry.card.id)}
                  >
                    <span className="hand-card-icon-circle">
                      <CardIcon id="MISTAKE" size={20} color={mistakeTheme.ink} />
                    </span>
                    <span className="hand-card-name">{entry.card.name}</span>
                    <RuleLines tex={entry.card.rule} className="hand-card-example" />
                  </button>
                </div>
              );
            })}
          </div>

          <div className="action-bar">
            <button
              type="button"
              className="action-btn action-btn--calc"
              onClick={handleCalculate}
            >
              <SweepIcon />
              <span>{en.play.calculateButton}</span>
            </button>
            <button
              type="button"
              className="action-btn action-btn--undo"
              disabled={state.engine.history.length === 0}
              onClick={handleUndo}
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
                  {optNode && (
                    <FitTexLine tex={optNode.tex} className="choose-option-tex" />
                  )}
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

      {activeStep && (
        <Modal title={en.play.stepModalTitle} onClose={() => setActiveStep(null)}>
          <div className="step-modal-content">
            <h2 className="modal-title">{en.play.stepModalTitle}</h2>

            {activeStepFrom && (
              <div className="step-modal-expr">
                <FitTexLine tex={activeStepFrom.tex} className="step-modal-tex" />
              </div>
            )}

            <div className="howto-step-action">
              {activeStep.card === "CALC" ? (
                <span className="action-btn action-btn--calc howto-calc-pill">
                  {en.play.calculateButton}
                </span>
              ) : (
                activeStepTool && (
                  <ToolMiniCard tool={activeStepTool} className="howto-step-card" />
                )
              )}
            </div>

            {activeStepSay && (
              <p className="step-modal-say">
                <MathText text={activeStepSay} />
              </p>
            )}

            {activeStepTo && (
              <div className="step-modal-expr step-modal-expr--after">
                <FitTexLine tex={activeStepTo.tex} className="step-modal-tex" />
              </div>
            )}

            {activeStep.card === "T09" && onOpenBalancing && (
              <button
                type="button"
                className="howto-balancing-btn"
                onClick={onOpenBalancing}
              >
                {en.balancing.openButton}
              </button>
            )}

            <button
              type="button"
              className="modal-close-btn"
              onClick={() => setActiveStep(null)}
            >
              {en.play.closeButton}
            </button>
          </div>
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

      {pulledEntry && (
        <div
          className="card-zoom-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={pulledEntry.card.name}
          onClick={(e) => {
            if (e.target === e.currentTarget) handleReturnToHand();
          }}
        >
          <div className="card-zoom-stage">
            {pulledEntry.kind === "tool" ? (
              <GameCard
                kind="tool"
                card={pulledEntry.card}
                className="game-card--zoomed"
                onCardClick={handleReturnToHand}
              />
            ) : (
              <GameCard
                kind="fake"
                card={pulledEntry.card}
                className="game-card--zoomed"
                onCardClick={handleReturnToHand}
              />
            )}
            <div className="card-zoom-actions">
              <button
                ref={playZoomBtnRef}
                type="button"
                className="card-zoom-play-btn btn-primary"
                onClick={handlePlayPulled}
              >
                {en.play.playCardButton}
              </button>
              <button
                type="button"
                className="card-zoom-back-btn"
                onClick={handleReturnToHand}
              >
                {en.play.backToHandButton}
              </button>
              {pulledEntry.kind === "tool" &&
                pulledEntry.card.id === "T09" &&
                onOpenBalancing && (
                  <button
                    type="button"
                    className="howto-balancing-btn"
                    onClick={onOpenBalancing}
                  >
                    {en.balancing.openButton}
                  </button>
                )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
