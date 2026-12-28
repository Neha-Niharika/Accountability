# Accountability

Goal tracker with groups, streaks, rewards and punishments. React 19 (Vite) + React Router 7 +
Firebase Auth + Cloud Firestore, plain CSS. Setup, scripts and data model are in `README.md`;
this file holds what is easy to get wrong.

## Architecture

- **No backend.** The browser talks to Firestore directly, so `firestore.rules` is the only
  access control and server-side validation. Client validation is for user messages only.
- Flow: `pages/` → `components/` + `hooks/` → `services/` → Firestore. Only `services/`,
  `context/` and `firebase/` import from `firebase/*`.
- Pure logic lives in `src/utils/` (no React, no Firestore).

## Changing data or fields

A new or changed field or collection usually touches all of these:

1. `firestore.rules`: goals, profiles, groups and stakes are checked with exact field lists,
   so an unlisted field is rejected with `permission-denied`
2. the service in `src/services/`, and its data-model header comment
3. `src/utils/validation.js` (length limits match the rules)
4. delete and leave cleanup: Firestore does not delete subcollections (`deleteGoal`,
   `deleteGroupGoal`, `leaveGroup`, `deleteGroup`)
5. `tests/firestore.rules.test.js` and the data model in `README.md`

Values duplicated in code and rules: goal categories (`utils/constants.js`), group code
alphabet (`utils/groupCode.js`).

## Domain rules

- Dates are `'YYYY-MM-DD'` strings in the user's **local** day. Use `utils/dates.js`; never
  `toISOString()` for a date key.
- Weeks run Monday to Sunday. A weekly goal is done once `timesPerWeek` days that week have a
  record (once if unset).
- A goal with frequency `once` (only steps of a big goal) is finished by its tick: `setGoalTick` saves
  the record and the status together. Week, Month, the check-in and streaks leave it out.
- Daily minimum: up to 3 personal daily goals with `coreSince`/`coreUntil` dates. On days it has
  goals, only they count for the personal streak (`utils/minimum.js`).
- Counter goals (`utils/counters.js`) keep an amount per date; week and month totals are sums.
  They show in Week, Month, check-in and review, and never affect streaks.
- A document existing means done (`progress`, `checkins`) or claimed (`stakeClaims`). Undo deletes it.
- Streaks count daily goals only and need 100% of due goals. A day with nothing due is skipped.
  An unfinished today never breaks one.
- The group deal is judged per Monday–Sunday week (`utils/groupDeal.js`): every member must reach
  `need` percent or all get the punishment. Results are computed, not stored; only settings and
  claims are. A changed pass mark applies from that week (`stakes.earlier`). Weeks before `stakes.since` or `WEEKLY_DEAL_FROM` do not count.
- A plan's rewards at 25/50/75/100% count steps done out of all steps up to its `endDate`
  (`utils/goalRewards.js`).
- Personal rewards are a list (`rewardItems`): good days since `startedOn` against a random target
  per cost band; an uncovered missed day adds 7 (`utils/rewards.js`).
- Personal streaks have freezes from `FREEZES_FROM` (1 per 7 good days, at most 2, computed).
- A plan is a big goal. Its picture is a `vision` card with `planId` (older cards match by
  title); cards without a plan are picture only.
- Planner to-dos, plans, the vision board and the period log are private and never affect
  streaks. A plan's steps are ordinary goals (`goalIds`, last step first; limits in `STEP_KINDS`);
  deleting the plan asks whether to delete them too. Older plans keep weekly steps as texts (`weekly`,
  `done`).
- Unfinished to-dos of the last 30 days show under today; ticking or starring one moves it to today.
- Points and levels are computed from good days; the group leaderboard shows the same week percent
  as the deal (`weekResult`).
- Group goals have no dates of their own; they take the group's (`withDates`). Old groups have
  none and start on their creation day.
- Only the group owner manages goals, dates and stakes, and may check in for another member.

## Conventions

- JSX and ES modules, no TypeScript. No semicolons, single quotes, 2 spaces.
- Comments explain *why*, in plain words, for a reader learning the codebase.
- Services call `ensureOnline()` before every write.
- Errors reach the user through `getFirestoreErrorMessage`, `getGroupErrorMessage` or
  `getAuthErrorMessage`, never as raw codes.
- Data-loading hooks ignore results that arrive after unmount (`ignore` flag).
- Styling: `src/index.css` and its design tokens. Red is for a page's one main button and for
  warnings; other buttons are `btn-dark` or `btn-secondary`. Use `components/Select.jsx`, not
  `<select>`. No UI library.
- From 1024px wide a page never scrolls: put its parts in `.columns` > `.column`; only a column may
  scroll. Check new UI at phone width and at 1536×730.
- A change the user will see is shown first with `/acc-what-changes`, and built once they approve it.

## Verify

```bash
npm run lint
npm test             # stats unit tests
npm run test:rules   # rules tests on the emulator: only when the user asks for it
npm run build
```

`npm test` runs only `tests/stats.test.js`. A new unit test file must be added to that script.

## Live data and deploys

**Hard rule: never `git commit` or `git push` without permission**, on any branch. Ask each time;
one yes does not cover the next.

Ask before any of these:

- pushing to `main` (Vercel deploys it to the live app)
- `npm run deploy` or `firebase deploy` (rules deploy separately from the site)
- `scripts/backfill-group-checkins.mjs --apply` (Admin SDK, skips the rules, writes real data)

Never commit `.env.local`, service-account JSON or backfill data files (they hold member names).
