---
name: acc-build
description: Use when the user invokes /acc-build, approves a sample, or asks to implement a feature or fix in the Accountability app. Creates a branch from main, implements, tests and reports. Does not commit or push.
---

# Build a change

Task: $ARGUMENTS

If the task is empty or unclear, ask with AskUserQuestion and wait. Build only what was approved.
If the user will see the change and hasn't approved it yet, do `/acc-what-changes` first.

## Steps

1. Create the branch: `git fetch origin`, then `git switch -c feat/<short-name> origin/main`.
   - If the change needs work from a pull request that is not merged yet, branch from that
     branch instead, and tell the user why.
   - If the working tree has changes that belong to something else, ask before moving them.
2. Read the files you will change.
3. Implement following `CLAUDE.md`, starting from the approved copy if there is one. Stay in scope;
   mention other problems instead of fixing them.
4. If data or fields changed, work through the "Changing data or fields" list in `CLAUDE.md`.
   If users have to learn something new, add a tutorial step in `src/utils/tutorial.js`.
5. Add tests for new logic in `src/utils/` or `firestore.rules`, directly or with the `acc-test-writer` agent.
6. Run `npm run lint`, `npm test` and `npm run build`. If `firestore.rules` changed, also run the
   `acc-rules-reviewer` agent. Never start the Firebase emulator (`npm run test:rules`) unless the
   user asks; say that the rules tests were not run.
7. Try the change in the browser at phone width and at 1536×730. If the app looks different now,
   rebuild the README's demo (`/acc-what-changes`, last section).
8. Report: the branch, what changed, what you ran and its result, what you could not check, and
   how to try it. If rules changed, follow `/acc-firebase-rules`.
9. Ask whether to commit, push and raise the PR (`/acc-ship`). Wait for the answer.
