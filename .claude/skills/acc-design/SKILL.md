---
name: acc-design
description: Use when the user invokes /acc-design or asks to plan or design a feature or change in the Accountability app before writing code. Produces one recommendation - screens, data model, security rules, files to touch, tests and open questions. Writes no code.
---

# Design a change

Task: $ARGUMENTS

If the task is empty or could mean different things, ask with AskUserQuestion and wait.

## Steps

1. Read the code the change touches. For a question spanning many files, use the `acc-explorer` agent.
2. Reuse first: look for an existing component, hook, service function or util before proposing a new one.
3. Present **one** design, not a menu of options:
   - **What the user sees**: screens and states, including loading, empty, error and offline
   - **Data**: documents and fields, and how existing data without them behaves
   - **Rules**: who may read and write, and what gets validated
   - **Files to touch**
   - **Tests**: stats cases and rules cases
   - **Deploy**: whether `firestore.rules` must be deployed, and before or after the site
   - **Open questions**
4. Wait for approval. When approved, suggest `/acc-build`.

If the change contradicts a rule in `CLAUDE.md` or what the code does, say so with `file:line`
before designing around it.
