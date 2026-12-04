# Algebra Tools (working title) - rules for the coding agent
Read this before every task.

## What this is
A browser game where algebraic properties are playable "tool cards". A player changes an expression only by playing a tool card. Fake cards are common misconceptions dressed up as properties. Tier 1 = pre-algebra with numbers, Tier 2 = algebra, Tier 3 = university. Players range from lower secondary to first-year university.

## Workflow
1. Write a short plan (files, changes, tests) and STOP for approval before coding.
2. Change only the files the task card allows.
3. Keep tasks small; propose splitting anything over ~300 changed lines.

## Hard rules
1. Do not edit src/content/ (verified maths content) unless the task card creates it or says OVERRIDE.
2. Before saying done: npm run build passes, npm test passes (report the totals line), and the changed screens are checked in the browser at 390 px phone width and at desktop width.
3. No AI/LLM APIs, API keys, analytics or network calls. Bundle all assets; no CDN.
4. Maths is rendered with KaTeX from the bundled npm package.
5. Keep the credit line "Technical help: Hafiz Zakaria · JSM, FKC, UniMAP" on the title screen.
6. One-handed use: everything works by tap or click alone, buttons at least 44 px, no dragging required, no key combinations. Any timer must have an off switch.
7. All user-facing text lives in src/i18n/en.ts (a Malay file comes later).
8. No npm packages beyond react, react-dom, katex, vitest and their types without saying why in the plan.

## Report at the end
Files changed, build result, test totals line, what you saw in the browser, anything unsure. One commit per task.
NEVER run git push yourself, even in Auto mode. Stop after committing and tell the user "Ready to push"; the user pushes after Claude has reviewed the commit.
