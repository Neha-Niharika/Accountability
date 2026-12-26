# Accountability: customer UI/UX review

26 December 2026 · local build (`localhost:5173`) · new test account

## My review as a customer

**Overall: 7 / 10.** It looks calm and friendly, and the basics work: I made a goal, ticked it,
saw a streak, started a group and left a note, all without instructions or errors.

What holds it back is that **the thing I came to do is rarely the first thing I see**. On my phone
I open the app and get a greeting, tabs, filters and four number boxes. I have to scroll to find my
goals. After that, the small annoyances are mostly guessing what an icon means.

| Area | Score | In short |
| --- | --- | --- |
| Look and feel | 8 | Consistent, soft, readable. Red buttons are easy to find |
| First use | 6 | Clear empty states, but sign-in never says what the app is |
| Navigation | 5 | Icons with no words; Sign out is one tap from Groups |
| Daily check-in | 6 | One tap, but the list starts below the screen |
| Progress views | 8 | Week grid, month heatmap and streaks are the best part |
| Groups | 7 | Quick to create and share; management sits in the way |
| Phone layout | 7 | No sideways scrolling; small day buttons |
| Accessibility | 6 | Visible focus ring and labelled buttons; no text on icons |

## What works well (keep these)

- Empty screens say what to do next and give one button.
- Form errors appear under the field in plain words.
- Ticking a goal is one tap, and the circle and badge update.
- The Week tab lets me fill in past days, and shows the next streak milestone.
- The group join code is large, with Copy invite and Share.
- "Save note" appears only once I start typing.
- Rewards samples ("Hot chocolate") make setup a few taps.
- No console errors on the Today page, the only page I checked for them.

## Findings

### High

**1. Today's goals are below the screen.**
In a 390 × 690 phone frame the first goal starts 787px down. On a group page it starts 996px down.
The four boxes (Completed, Pending, Today's goals, Done %) repeat one fact.
*Fix:* goal list first; shrink the summary to one line and a progress bar ("2 of 3 done").

**2. Icons without words.**
All five bottom-bar buttons and the category filters show only an icon, with no tooltip.
I had to tap to learn what they do. (Screen readers do get names.)
*Fix:* add short labels under the bar icons and names beside the filter icons.

**3. Sign out sits in the main bar and acts immediately.**
It is next to Groups, and one tap signs me out. The sign-in screen then says "Please sign in to
continue", as if something had gone wrong.
*Fix:* move it into a menu under the avatar; show that message only after a redirect.

**4. No way to reset a forgotten password.**
The sign-in screen has no "Forgot password?" link, so a customer who forgets is locked out.
*Fix:* add a reset-by-email link (Firebase Auth supports it).

### Medium

**5. After creating a goal, the big red button is "Mark as completed".**
I expected it to mean "done today", but it ends the goal. Today's "Mark done" is further down.
*Fix:* make today's check the main button; rename the other to "Finish goal" in a quieter style.

**6. Day buttons are small.**
29px on my Week tab and 32px on the group's; about 44px is comfortable for a thumb.
*Fix:* enlarge the tap area, even if the circle stays the same size.

**7. "Manage group" sits between my progress and the group's goals.**
*Fix:* move it below the goals, or behind a settings icon.

**8. Sign-in and sign-up don't introduce the app.**
No name, no line about goals with friends. Someone opening an invite link learns nothing.
*Fix:* add the name and one sentence.

**9. Rewards disappear when I have no goals.**
I saved a reward, deleted my goals, and the Rewards tab showed only "No goals yet", so I couldn't
see or change what I had saved.
*Fix:* always show saved rewards.

### Low

10. Week and Month show the date range twice, once above the card and again inside it.
11. Streak encouragement ("2 days more to reach 3") is red, which reads as a warning.
12. The red number on the avatar looks like a notification.
13. Password fields have no show/hide, and sign-up shows no password rules beforehand.
14. On a wider screen the New goal form sits left, leaving empty space on the right.

## How I tested, and limits

- Chrome. Phone results come from a 390px frame inside the browser, not a real phone.
- One account, so I did **not** test joining by code, other members' rows or owner check-ins for others.
- Also not tested: editing a goal, the Completed filter, claiming a reward, offline mode, slow networks.
- Scores are my judgement, not a measurement or a study with real users.

## Upgrade: vision board and planner

Add new screens and new data; leave goals, check-ins, streaks and groups as they are.

| Phase | What you get | Data |
| --- | --- | --- |
| 0. Fix first | Findings 1 to 4, so new screens start on a clear base | none |
| 1. Navigation | Home, Planner, +, Vision, Groups. My goals linked from Home; Sign out in the avatar menu | none |
| 2. Vision board | Private grid of text and colour cards (title, note, colour, optional linked goal) | `users/{uid}/vision/{cardId}` |
| 3. Planner | Day / Week / Month tabs: the goals due, plus your own to-dos | `users/{uid}/tasks/{taskId}` |
| 4. Extras | Carry unfinished tasks forward, review notes | decide after using it |

**Keeping today's behaviour safe**

- To-dos and vision cards never count toward streaks, rewards or group scores.
- Add new blocks to `firestore.rules` and leave the existing ones alone; private to the owner,
  with exact field lists.
- For each phase: rules, a service in `src/services/`, limits in `src/utils/validation.js`,
  rules tests and `README.md`.
- Reuse `utils/dates.js`, `utils/progress.js`, `useProgressRange`, `TodayGoalItem`,
  `EmptyState`, `FormField` and the existing tabs and colours.

**Still to decide: what the planner holds**

- **To-dos and top three priorities** (suggested): quickest to build and use daily.
- **Time blocks:** hour-by-hour day view; more work, harder on a phone.
- **Reflection:** intentions and an end-of-period note; can be added to either of the others.
