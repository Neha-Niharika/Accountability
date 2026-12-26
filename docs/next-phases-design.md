# Next phases: design (waiting for approval)

Sample screens: [mockups/next-phases.html](mockups/next-phases.html). No app code has changed.

## What changes from today
Personal rewards are now earned from the streak and computed, not stored (`CLAUDE.md`, Domain rules;
`stakeEvents` in `src/utils/stats.js`). The new **weekly review replaces that for personal goals**.
Old claims are kept. Group rewards stay as they are.

## Reward rule
Each reward has a name and a cost. When added, the app draws a target once, at random, from the band
for its cost: up to ₹200, 8 to 12 good days; up to ₹500, 13 to 18; up to ₹1,500, 19 to 30; up to
₹5,000, 35 to 50; above, 60 to 90. A good day is one with the daily minimum done, counted from when
the reward was added.

- Home shows the nearest one: "2 more streak days to earn Hot chocolate".
- Punishment: a missed day that no freeze covers pushes every waiting reward back 7 days. The day
  count is kept, not reset.
- Claiming a reward draws a new target for next time. The app moves no money.
- This replaces the weekly fun budget, and personal typed punishments. Group punishments stay.

## Vision board
Art and a line of encouragement are chosen from words in the title; the user can try another. A new
goal suggests its own card.

## Focus timer
Focus, short and long break (long after 4), presets 25/5, 50/10, 15/3, sound and auto-start options.
Each finished focus session (or 5+ minutes stopped early) is saved in
`users/{uid}/sessions/{id}` with a label and length. It shows in today's achievements, the check-in
and the Sunday review; 45 minutes on Study block ticks that goal. Time left is read from the clock.
A locked phone or closed app gives no alert.

## New goal with suggested steps
Typing a goal suggests weekly and daily steps from a built-in list matched on its words (no AI
service: the app has no backend). Edit or untick them, then add everything at once. Daily steps join
the daily minimum only if there is room under 3.

## Male or female, asked once
Asked after sign-in if not answered yet, saved in `users/{uid}/settings/me`, changeable from Me. The
period tracker is shown only for "Female"; choosing otherwise hides it and keeps the entries.

## Period tracker
Add a period (first and last day) for today or any date in the past 12 months; remove wrong ones.
Refused: future dates, over 14 days, overlaps. Saved in `users/{uid}/periods/{startDate}`.
Next start = last start + the average of up to 6 recent cycles, leaving out gaps over 60 days (likely
a missed entry). With one entry, a 28-day guess, labelled as such. Shows a likely range.

## 7 pm check-in
A banner asks what you achieved and missed, with an optional note, saved in
`users/{uid}/checkins/{date}` and shown in the weekly review. It appears at 7 pm if the app is open,
or the next time you open it that evening. A notification while the app is closed would need push
messaging and a server, which is not included.

## Animation and pictures
A plant that grows with the daily minimum, pictures on goals, rewards and vision cards, and short
transitions. Drawn in SVG, CSS and emoji; all respect reduced motion.

## Accountability stays the point
Kept: daily ticks, Today, Week (fill past days) and Month views, streaks, group shared goals with
check-ins and notes, group punishments. Added: owed punishments stay on Home until marked done; a
nudge for a member who hasn't checked in; a check-in with no answer pre-selected.

## Nudge and cheer
Nudge: a reminder to a group member who hasn't checked in today. Cheer: a well done to one who
has. Pick a ready-made line; one of each per friend per day. Saved in `groups/{groupId}/cheers`, seen
when the friend next opens the app (no push).

## Sunday review
One screen: days done, what slipped, reward or punishment, next week's top 3, and an opt-in to share
done and slipped with a group. Saved in `weeklyReviews/{monday}`.

## Goals
Tap a quarter goal to see its month, this week's steps and today's step.

## Missed tasks
In the check-in, each missed task needs a reason and one thing to do differently. Shown in the review.

## Daily win
Finishing the daily minimum unlocks 30 minutes of social media or an episode, with a countdown.
It does not block or track other apps.

## Counter goals
Goals built up in steps: a tap adds one (water: 250 ml towards at least 3 L) and reaching the target
marks the day or week done. Suits water, problems, applications, pages, words, savings and friends
contacted; not single yes-or-no habits such as vitamins.

Counter goals are daily goals: they appear in Week, Month, the check-in (answered from the count,
with a reason when missed) and the Sunday review. Weekly and monthly ones show their running total.
They don't change the streak or the daily minimum. The app will need to keep a count per day.

## Build order
| Step | What | New data (under `users/{uid}` unless shown) |
| --- | --- | --- |
| A | Reward list, weekly review; freezes, flame, plant; 7 pm check-in | `rewardItems`, `weeklyReviews/{monday}`, `checkins/{date}`; freezes computed |
| A2 | Focus timer | `sessions` |
| B | Quarter, month, week goals; suggested steps; link daily goals | `plans`, `milestones`, goal field `planId` |
| C | Planner (day, week, month; top 3) | `tasks` |
| D | Vision board; period log | `vision`, `periods` |
| E | Leaderboard, cheers, points, levels, badges | `groups/{groupId}/cheers`; rest computed |

Freezes: earn 1 per 7 good days, hold 2, used automatically, counted from the day the feature starts.

## Screens and states
Bottom bar: Home, Planner, Goals, Groups, Me; "+" becomes an add button on each screen.
Every screen keeps the current loading, error, offline and empty patterns (`EmptyState`, `LoadError`,
`ensureOnline`).

## Rules
Everything under `users/{uid}` is owner-only with exact field lists and length limits. Cheers:
group members read; you create or delete only your own. Deleting a plan, or leaving or deleting a
group, cleans up its records. Publish rules before the site that needs them, at each step.

## Files
`firestore.rules`, one service per new collection, `utils/stats.js` (freezes) and new pure files for
the weekly score, points and period estimate, `validation.js`, `App.jsx`, `Navbar.jsx`,
`Dashboard.jsx`, `index.css`, `README.md`.

## Tests
Cost bands, random draw limits, push on a missed day; freeze earn, use and cap; period estimate with 0, 1 and several cycles;
points. Rules: owner-only access and bad fields for each new collection; cheers by non-members.

## Open questions
1. Your real rewards and costs.
2. Are the day ranges and the 7-day push fair?
