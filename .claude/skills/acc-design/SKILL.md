---
name: acc-design
description: Use when the user invokes /acc-design or asks to plan, design, mock up or preview a feature or change in the Accountability app before it is built. Shows the change in docs/mockups/sample.html for approval. Changes no app code.
---

# Design a change

Task: $ARGUMENTS

If the task is empty or could mean different things, ask with AskUserQuestion and wait.

## Steps

1. Read the code the change touches. For a question spanning many files, use the `acc-explorer` agent.
2. Reuse first: look for an existing component, hook, service function or util before proposing a new one.
3. Show the change in `docs/mockups/sample.html`, one self-contained file the user can click through:
   - phone width, the app's colours from `src/index.css`, made-up data
   - add to the file if it exists, so earlier screens stay
   - pop-ups stay open when clicked inside: no replayed animation, scroll jump or lost typing
   - no real names, goals or other personal details: the repo is public
4. Open it in a browser (`npm run dev`, then `/docs/mockups/sample.html`), click through the new
   parts, and say what you could not check.
5. Reply with the link and, briefly: what changes on screen, new data and rules, files to touch,
   whether rules need publishing, and open questions. Recommend **one** design.
6. Wait for approval. Change requests go back into the sample. When approved, continue with
   `/acc-build`.

If the change contradicts a rule in `CLAUDE.md` or what the code does, say so with `file:line`
before designing around it.
