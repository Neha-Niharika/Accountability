---
name: acc-review
description: Use when the user invokes /acc-review or asks to review uncommitted changes, a commit or a branch in the Accountability app. Checks security rules, data integrity, date and streak logic and UI states. Read-only.
---

# Review a change

Scope: $ARGUMENTS (empty means staged and unstaged changes, including new files)

## Steps

1. Get the diff with `git status`, `git diff HEAD`, `git show` or `git diff main...<branch>`.
2. If `firestore.rules` or `src/services/` changed, run the `acc-rules-reviewer` agent.
3. Check:
   - writes send exactly the fields the rules accept
   - deletes and leaves clean up subcollections
   - date keys are local; week, streak and group-date edge cases hold
   - existing data without new fields still loads
   - loading, empty, error and offline states; phone width
   - tests cover the new behaviour
4. Run `npm run lint` and `npm test`.
5. Report **Blocking**, **Should fix** and **Nits**, each with `file:line` and what goes wrong
   for a user. Say so plainly if there is nothing to fix. Do not edit files.
