---
name: acc-design
description: Use when the user invokes /acc-design or asks to plan or design a feature or change in the Accountability app that leaves choices open. Settles on one design and shows it with /acc-what-changes for approval. Changes no app code.
---

# Design a change

Task: $ARGUMENTS

If the task is empty or could mean different things, ask with AskUserQuestion and wait.

## Steps

1. Read the code the change touches. For a question spanning many files, use the `acc-explorer` agent.
2. Reuse first: look for an existing component, hook, service function or util before proposing a new one.
3. Show the design with `/acc-what-changes`: the app now beside the app with the change.
4. Reply with the link and, briefly: what changes on screen, new data and rules, files to touch,
   whether rules need publishing, and open questions. Recommend **one** design.
5. Wait for approval. Change requests go back into the sample. When approved, continue with
   `/acc-build`.

If the change contradicts a rule in `CLAUDE.md` or what the code does, say so with `file:line`
before designing around it.
