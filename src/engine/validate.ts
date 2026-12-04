import katex from "katex";
import { FAKES, TOOLS } from "../content/cards";
import { approxEqual, evalJs } from "./evaluate";
import { DEFAULT_SAMPLES, type ExprNode, type Puzzle } from "./types";

const TOOL_IDS = new Set(TOOLS.map((t) => t.id));
const FAKE_IDS = new Set(FAKES.map((f) => f.id));

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

export function validatePuzzle(p: Puzzle): string[] {
  const errors: string[] = [];
  const addError = (msg: string) => {
    errors.push(`${p.id}: ${msg}`);
  };

  // (a) Basic structure: tier, par, unique node ids, valid start/targets/move endpoints
  if (p.tier !== 1 && p.tier !== 2 && p.tier !== 3) {
    addError(`tier must be 1, 2, or 3 (got ${String(p.tier)})`);
  }
  if (!Number.isInteger(p.par) || p.par < 1) {
    addError(`par must be an integer >= 1 (got ${String(p.par)})`);
  }

  const nodeMap = new Map<string, ExprNode>();
  for (const node of p.nodes) {
    if (nodeMap.has(node.id)) {
      addError(`duplicate node id "${node.id}"`);
    } else {
      nodeMap.set(node.id, node);
    }
  }

  const startNode = nodeMap.get(p.start);
  if (!startNode) {
    addError(`start node "${p.start}" does not exist`);
  } else if (startNode.trap) {
    addError(`start node "${p.start}" must not be a trap`);
  }

  const targetSet = new Set<string>();
  if (p.targets.length === 0) {
    addError("targets must not be empty");
  }
  for (const targetId of p.targets) {
    const targetNode = nodeMap.get(targetId);
    if (!targetNode) {
      addError(`target node "${targetId}" does not exist`);
    } else {
      targetSet.add(targetId);
      if (targetNode.trap) {
        addError(`target node "${targetId}" must not be a trap`);
      }
    }
  }

  // (b) & (c) Moves: valid endpoints, valid cards, trap rules
  const forwardAdj = new Map<string, { to: string; card: string }[]>();
  const reverseAdj = new Map<string, string[]>();
  const trapSources = new Map<string, string[]>();

  for (const node of p.nodes) {
    forwardAdj.set(node.id, []);
    reverseAdj.set(node.id, []);
  }

  const usedCards = new Set<string>();

  for (const move of p.moves) {
    const fromNode = nodeMap.get(move.from);
    const toNode = nodeMap.get(move.to);

    if (!fromNode) {
      addError(`move endpoint from "${move.from}" does not exist`);
    }
    if (!toNode) {
      addError(`move endpoint to "${move.to}" does not exist`);
    }

    const isCalc = move.card === "CALC";
    const isTool = TOOL_IDS.has(move.card);
    const isFake = FAKE_IDS.has(move.card);

    if (!isCalc && !isTool && !isFake) {
      addError(`unknown card "${move.card}" in move ${move.from}->${move.to}`);
    } else if (!isCalc) {
      usedCards.add(move.card);
    }

    if (fromNode && toNode) {
      if (fromNode.trap) {
        addError(`trap node "${move.from}" must not have outgoing move to "${move.to}"`);
      }
      if (isFake) {
        if (!toNode.trap) {
          addError(`fake move "${move.card}" (${move.from}->${move.to}) must go to a trap node`);
        } else {
          const sources = trapSources.get(toNode.id) ?? [];
          sources.push(fromNode.id);
          trapSources.set(toNode.id, sources);
        }
      }
      if ((isTool || isCalc) && toNode.trap) {
        addError(`move "${move.card}" (${move.from}->${move.to}) must not go to trap node "${move.to}"`);
      }

      if (!fromNode.trap && !toNode.trap && (isTool || isCalc)) {
        forwardAdj.get(fromNode.id)?.push({ to: toNode.id, card: move.card });
        reverseAdj.get(toNode.id)?.push(fromNode.id);
      }
    }
  }

  for (const node of p.nodes) {
    if (node.trap && (trapSources.get(node.id)?.length ?? 0) === 0) {
      addError(`trap node ${node.id} has no fake move leading to it`);
    }
  }

  // (d) Hand checks
  const handSet = new Set<string>();
  for (const cardId of p.hand) {
    if (cardId === "CALC") {
      addError('hand must not contain "CALC"');
      continue;
    }
    if (handSet.has(cardId)) {
      addError(`duplicate card "${cardId}" in hand`);
      continue;
    }
    if (!TOOL_IDS.has(cardId) && !FAKE_IDS.has(cardId)) {
      addError(`unknown card "${cardId}" in hand`);
      continue;
    }
    handSet.add(cardId);
  }

  for (const cardId of usedCards) {
    if (!handSet.has(cardId)) {
      addError(`card "${cardId}" is used in moves but missing from hand`);
    }
  }

  // (e) Reachability & no dead ends (except traps)
  if (startNode && !startNode.trap) {
    const reachableFromStart = new Set<string>([p.start]);
    const queue: string[] = [p.start];
    for (let i = 0; i < queue.length; i++) {
      const curr = queue[i];
      for (const edge of forwardAdj.get(curr) ?? []) {
        if (!reachableFromStart.has(edge.to)) {
          reachableFromStart.add(edge.to);
          queue.push(edge.to);
        }
      }
    }

    for (const node of p.nodes) {
      if (!node.trap && !reachableFromStart.has(node.id)) {
        addError(`non-trap node "${node.id}" is unreachable from start "${p.start}"`);
      }
    }

    const canReachTarget = new Set<string>(targetSet);
    const revQueue: string[] = [...targetSet];
    for (let i = 0; i < revQueue.length; i++) {
      const curr = revQueue[i];
      for (const prev of reverseAdj.get(curr) ?? []) {
        if (!canReachTarget.has(prev)) {
          canReachTarget.add(prev);
          revQueue.push(prev);
        }
      }
    }

    for (const nodeId of reachableFromStart) {
      if (!canReachTarget.has(nodeId)) {
        addError(`node "${nodeId}" is a dead end with no path to any target`);
      }
    }

    // (f) 0-1 BFS shortest path from start to any target equals par
    const dist = new Map<string, number>([[p.start, 0]]);
    const deque: string[] = [p.start];

    while (deque.length > 0) {
      const curr = deque.shift()!;
      const currDist = dist.get(curr)!;
      for (const edge of forwardAdj.get(curr) ?? []) {
        const weight = edge.card === "CALC" ? 0 : 1;
        const nextDist = currDist + weight;
        const known = dist.get(edge.to);
        if (known === undefined || nextDist < known) {
          dist.set(edge.to, nextDist);
          if (weight === 0) {
            deque.unshift(edge.to);
          } else {
            deque.push(edge.to);
          }
        }
      }
    }

    let shortest = Infinity;
    for (const targetId of targetSet) {
      const d = dist.get(targetId);
      if (d !== undefined && d < shortest) {
        shortest = d;
      }
    }

    if (shortest === Infinity) {
      addError(`no target is reachable from start "${p.start}" to verify par ${p.par}`);
    } else if (shortest !== p.par) {
      addError(`par is ${p.par}, but shortest path from "${p.start}" to target is ${shortest}`);
    }
  }

  // (g) KaTeX rendering for node tex and goal $...$ segments
  for (const node of p.nodes) {
    try {
      katex.renderToString(node.tex, { throwOnError: true, displayMode: true });
    } catch (e) {
      addError(`node ${node.id} tex failed: ${errorMessage(e)}`);
    }
  }

  const goalSegments = p.goal.split("$");
  if (goalSegments.length % 2 === 0) {
    addError('goal has unbalanced "$" delimiters');
  } else {
    for (let i = 1; i < goalSegments.length; i += 2) {
      try {
        katex.renderToString(goalSegments[i], { throwOnError: true, displayMode: false });
      } catch (e) {
        addError(`goal tex failed: ${errorMessage(e)}`);
      }
    }
  }

  // (h) Simplify semantic checks
  if (p.kind === "simplify") {
    const samples = p.samples ?? DEFAULT_SAMPLES;
    const evalValues = new Map<string, number[]>();

    for (const node of p.nodes) {
      if (typeof node.js !== "string" || node.js.trim() === "") {
        addError(`node ${node.id} is missing js expression`);
        continue;
      }
      const vals: number[] = [];
      let failed = false;
      for (const sample of samples) {
        try {
          vals.push(evalJs(node.js, sample.x, sample.y ?? 0));
        } catch (e) {
          addError(`node ${node.id} js failed: ${errorMessage(e)}`);
          failed = true;
          break;
        }
      }
      if (!failed) {
        evalValues.set(node.id, vals);
      }
    }

    const startVals = evalValues.get(p.start);
    if (startVals) {
      for (const node of p.nodes) {
        const vals = evalValues.get(node.id);
        if (!vals) continue;

        if (!node.trap) {
          for (let i = 0; i < samples.length; i++) {
            if (!approxEqual(vals[i], startVals[i])) {
              addError(
                `non-trap node "${node.id}" value (${vals[i]}) differs from start "${p.start}" (${startVals[i]}) at sample ${i}`,
              );
              break;
            }
          }
        } else {
          const sources = trapSources.get(node.id) ?? [p.start];
          for (const sourceId of sources) {
            const srcVals = evalValues.get(sourceId);
            if (!srcVals) continue;
            const differsSomewhere = samples.some((_, i) => !approxEqual(vals[i], srcVals[i]));
            if (!differsSomewhere) {
              addError(
                `trap node "${node.id}" matches source node "${sourceId}" at all samples (fake is not wrong)`,
              );
            }
          }
        }
      }
    }
  }

  // (i) Solve semantic checks
  if (p.kind === "solve") {
    if (!p.solutions || p.solutions.length === 0) {
      addError("solve puzzle must have non-empty solutions");
    } else {
      for (const node of p.nodes) {
        if (typeof node.lhs !== "string" || node.lhs.trim() === "") {
          addError(`node ${node.id} is missing lhs expression`);
          continue;
        }
        if (typeof node.rhs !== "string" || node.rhs.trim() === "") {
          addError(`node ${node.id} is missing rhs expression`);
          continue;
        }

        const results: boolean[] = [];
        let failed = false;
        for (const sol of p.solutions) {
          try {
            const lhsVal = evalJs(node.lhs, sol, 0);
            const rhsVal = evalJs(node.rhs, sol, 0);
            results.push(approxEqual(lhsVal, rhsVal));
          } catch (e) {
            addError(`node ${node.id} js failed: ${errorMessage(e)}`);
            failed = true;
            break;
          }
        }

        if (failed) continue;

        if (!node.trap) {
          if (results.some((ok) => !ok)) {
            addError(`non-trap node "${node.id}" does not satisfy lhs = rhs at every solution`);
          }
        } else {
          if (results.every((ok) => ok)) {
            addError(`trap node "${node.id}" satisfies lhs = rhs at all solutions (fake is not wrong)`);
          }
        }
      }
    }
  }

  return errors;
}

export function validateAll(puzzles: readonly Puzzle[]): string[] {
  const errors: string[] = [];
  const seenIds = new Set<string>();

  for (const puzzle of puzzles) {
    if (seenIds.has(puzzle.id)) {
      errors.push(`${puzzle.id}: duplicate puzzle id`);
    } else {
      seenIds.add(puzzle.id);
    }
    errors.push(...validatePuzzle(puzzle));
  }

  return errors;
}
