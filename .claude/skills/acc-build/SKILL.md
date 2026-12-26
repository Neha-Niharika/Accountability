---
name: acc-build
description: Use when the user invokes /acc-build or asks to implement a feature or fix in the Accountability app. Implements, tests, runs lint and build, and reports. Does not push or deploy.
---

# Build a change

Task: $ARGUMENTS

If the task is empty or unclear, ask with AskUserQuestion and wait.

## Steps

1. Read the files you will change. For a new feature with open design choices, do `/acc-design` first.
2. Implement following `CLAUDE.md`. Stay in scope; mention other problems instead of fixing them.
3. If data or fields changed, work through the "Changing data or fields" list in `CLAUDE.md`.
4. Add tests for new logic in `src/utils/` or `firestore.rules`, directly or with the `acc-test-writer` agent.
5. Run `npm run lint`, `npm test` and `npm run build`. If `firestore.rules` changed, also run
   `npm run test:rules` and then the `acc-rules-reviewer` agent.
6. Report: what changed, what you ran and its result, what you could not check, how to try it
   in the browser, and whether rules need deploying.

Do not commit, push or deploy unless asked.
