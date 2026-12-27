---
name: acc-ship
description: Use when the user invokes /acc-ship or approves committing, pushing or raising a pull request for the Accountability app. Commits, pushes and opens the PR, only after the user says yes.
---

# Commit, push and raise a PR

Task: $ARGUMENTS

**Only with the user's approval for these changes**, given in chat: invoking this skill, or a yes
to "commit, push and raise the PR?". One approval does not cover later changes. Never merge, never
push to `main`, never deploy.

## Steps

1. `git status` and `git branch --show-current`. If on `main`, create a branch first.
2. Run `npm run lint`, `npm test` and `npm run build`. Stop and report if one fails.
3. Look at what will be committed. The repo is **public**: leave out `.env.local`,
   service-account JSON, backfill data, and anything with personal details (names, personal
   goals, health data). Say what you left out.
4. Commit with a short summary line and a few bullets saying what changes for the user.
5. `git push -u origin <branch>`.
6. `gh pr create` against `main`, or against the parent branch if it builds on an unmerged PR.
   The description says:
   - what changes
   - what to do before merging (publish rules first if they changed)
   - which checks ran and their results, and what was not tested
7. If GitHub times out, check with `gh pr list` whether the PR exists before trying again.
8. Reply with the PR link and what to do next. Offer `/acc-pr-review`.
