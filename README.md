# Accountability

Set goals, check them off each day, and keep each other on track in groups.

**Try the demo:** [on a computer](https://accountability2910.vercel.app/demo.html) or
[on a phone](https://accountability2910.vercel.app/demo-mobile.html) (made-up data, no sign-up)

**Live app:** https://accountability2910.vercel.app

Built with React 19 (Vite), React Router, Firebase Authentication and Cloud Firestore.
There is no custom backend: the browser talks to Firestore directly, and
[`firestore.rules`](firestore.rules) decides who may read and write what.

## Demo

The app with one made-up week in it. Click anything: nothing is saved, and reloading the page starts
over.

| On a computer | On a phone |
| --- | --- |
| [![Home on a computer: a 4-day streak, today's goals and a glass that fills as you drink water](docs/images/demo-home.jpg)](https://accountability2910.vercel.app/demo.html) | [![Three phone screens: Home, the evening check-in and a big goal](docs/images/demo-phone.jpg)](https://accountability2910.vercel.app/demo-mobile.html) |
| **[Open the computer demo](https://accountability2910.vercel.app/demo.html)** | **[Open the phone demo](https://accountability2910.vercel.app/demo-mobile.html)** |

The phone demo shows the app in a phone frame on your computer. On a real phone, both links open the
phone version.

Six things to try in either one:

1. **Check in.** The pop-up asks what you achieved and missed today. Mark each goal as achieved, still
   to do or missed, and pick a reason for the ones you missed.
2. **Unlock a reward.** On **Home**, tick the 20-minute run. Then open **Goals → Run a 5K** and press
   **Claim**.
3. **Drink some water.** On **Home**, press **+** next to the glass and watch it fill.
4. **Focus.** Open **Timer** and press **Resume**. The clock follows you to the other pages.
5. **Nudge a friend.** Open **Groups → Study crew**. Its **Rewards** tab shows who still has to reach
   80% for everyone to earn the shared reward.
6. **Start from zero.** Open **Me → Sign out → Create an account**, with a made-up name, email and
   password, to see what a new user sees.

| Big goals as pictures | A reward at every quarter of the way |
| --- | --- |
| [![Board with a picture for each big goal](docs/images/demo-goals.jpg)](https://accountability2910.vercel.app/demo.html#/goals?view=board) | [![A big goal with its steps and four rewards, the first ready to claim](docs/images/demo-rewards.jpg)](https://accountability2910.vercel.app/demo.html#/plans/run5k) |

| Focus timer | Groups |
| --- | --- |
| [![Focus timer paused at 24:43](docs/images/demo-timer.jpg)](https://accountability2910.vercel.app/demo.html#/timer) | [![A group of three with everyone's percent this week](docs/images/demo-group.jpg)](https://accountability2910.vercel.app/demo.html#/groups/studycrew) |

## How to use it

1. **Sign up** with your name, email and a password.
2. **Create a goal:** tap **New goal**, name it, pick a category, and choose daily or weekly.
3. **Pick your daily minimum:** edit up to three daily goals and tick **Part of my daily minimum**.
   Only these keep your streak.
4. **Tick it off** on Home each day. Missed a tick? Fill it in on the **Week** tab.
5. **Count as you go:** tap **+** for each glass of water, and add other counters if you like.
6. **Plan something big:** on **Goals**, tap **New goal with a plan**. Keep the suggested steps, change
   them or add your own; each one becomes a goal in your list. **Edit steps** changes them later.
7. **Add a reward** on the **Rewards** tab, with its cost. Good days unlock it.
8. **Check in** after 7 pm and look back with the **Sunday review**.
9. **Bring friends:** create a group and share its code.

New users get a step-by-step tutorial once, which they can skip, and a checklist on Home.
**Me → How it works** shows the tutorial again.

| Getting started | Today |
| --- | --- |
| ![A new user's Home with four first steps](docs/images/get-started.jpg) | ![Home with every goal done and 30 minutes off earned](docs/images/today.jpg) |

| Week | How it works |
| --- | --- |
| ![Week tab with a row of days per goal](docs/images/week.jpg) | ![The first step of the tutorial](docs/images/guide.jpg) |

## Features

**Personal goals**
- Daily or weekly goals with a category, start date and optional end date; a weekly goal can ask for
  1 to 7 days a week
- Pick up to three daily goals as your daily minimum: a ring fills as you do them, and only they
  keep your personal streak
- Finish a goal when you're done with it, or start it again; edit or delete it at any time

**Dashboard**
- **Today**: what is due today and what is left for this week, your own goals and your groups' goals,
  with one tap to check off. Goals in your daily minimum carry a tag
- **Week**: a Monday–Sunday grid per goal, showing done, missed and open days
- **Month**: a calendar heatmap from yellow (little done) to green (all done), a score per goal,
  and your current and best personal streak (days where every personal daily goal was done)
- Step back through past weeks and months

**Groups**
- Create a group and share its code; others join with the code
- Add shared goals; the group's start and end dates apply to all of them
- Each member checks in on their own goals and can leave a note; the owner can fill in anyone's day
- Week and Month tabs compare every member's progress side by side

**Your rewards, check-ins and focus**
- A reward list with costs; each unlocks after a number of good days drawn from its cost, a bar shows
  how far along you are, and a missed day pushes it back 7 days
- Counter goals (water, coding problems, pages, savings and more) shown in Week, Month and the
  Sunday review
- Finishing the daily minimum unlocks a 30-minute daily win
- Streak card with a flame; every 7 good days earn a freeze that covers a missed day
- Focus timer with breaks; after a session on a goal it asks whether to tick it
- Open the app after 7 pm and it asks how your day went: each goal is achieved, still to do or
  missed. You give a reason for each miss and one thing to do differently tomorrow
- Sunday review with the week's goals, your notes and next week's top three

**Group rewards and punishments** (on each group page)
- Judged every Monday to Sunday week: if every member does at least 80% of the group's check-ins
  (the owner can change the number), all get the shared reward; if anyone falls short, all get the
  punishment
- One bar per member against the pass mark, so you can see who to nudge
- One-tap samples like "Hot chocolate" or "Skip Instagram for 7 days", or type your own
- Mark past weeks' rewards claimed and punishments done
- A goal counts from the day it was added, a member from the day they joined

**Planning and your own corner**
- Planner with to-dos by day, week and month; what you didn't get to stays under today
- Plans that break a big goal into steps you do daily, on 1 to 7 days a week, or just once: suggested
  ones, your own, or both. Each step is a goal in your list and says which big goal it serves
- Rewards at 25, 50, 75 and 100 percent of a plan, counted as steps done out of all the steps up
  to its end date
- Goals in two views: a board where each big goal is a picture, and a list
- The review's top 3 lead next week's planner
- A private period tracker
- Nudge and cheer friends, with a weekly group leaderboard; levels and points

**Also**
- Works on phones and desktop; on a desktop each page fits the window, without page scrolling
- Shows a banner when you're offline, since changes can't be saved without a connection

## Tech stack

| Area      | Choice                                              |
| --------- | --------------------------------------------------- |
| UI        | React 19, React Router 7, plain CSS (no UI library) |
| Build     | Vite                                                |
| Auth      | Firebase Authentication (email and password)        |
| Database  | Cloud Firestore, secured by `firestore.rules`       |
| Hosting   | Vercel                                              |
| Tests     | Node's built-in test runner, Firestore emulator     |
| Lint      | oxlint                                              |

## Getting started

### Requirements

- Node 22 (`nvm use` reads `.nvmrc`)
- A Firebase project with **Email/Password** sign-in and **Firestore** enabled
- Java 21 or newer, only for the security rules tests (they run on the Firestore emulator)

### Run it locally

```bash
git clone https://github.com/Neha-Niharika/Accountability.git
cd Accountability
nvm use
npm install
cp .env.example .env.local   # then fill in your Firebase web app config
npm run dev
```

Open http://localhost:5173.

The values for `.env.local` come from Firebase console → Project settings → Your apps →
Web app. See [`.env.example`](.env.example) for the variable names. `.env.local` is
ignored by git.

Deploy the security rules to your Firebase project once, or the app can't read or write anything:

```bash
npx firebase login
npx firebase deploy --only firestore:rules
```

## Scripts

| Command              | What it does                                              |
| -------------------- | --------------------------------------------------------- |
| `npm run dev`        | Start the dev server                                      |
| `npm run build`      | Build for production into `dist/`                         |
| `npm run preview`    | Serve the production build locally                        |
| `npm run lint`       | Lint with oxlint                                          |
| `npm test`           | Unit tests for the week, month and streak statistics      |
| `npm run test:rules` | Test `firestore.rules` against the local emulator         |
| `npm run deploy`     | Build, then deploy to Firebase Hosting with the rules     |

## Testing

```bash
npm test             # fast, no setup needed
npm run test:rules   # needs Java 21+
```

The rules tests run against the Firestore emulator, never the real database.
If Java 21 isn't your default on macOS:

```bash
export PATH="$(/usr/libexec/java_home -v 21+)/bin:$PATH"
npm run test:rules
```

## Deployment

The live app is hosted on **Vercel**:

1. Import the GitHub repository in Vercel (framework preset: Vite).
2. Add the six `VITE_FIREBASE_*` variables from `.env.example` under Project settings → Environment variables.
3. In Firebase console → Authentication → Settings → Authorized domains, add your Vercel domain.

Vercel then builds and deploys on every push to `main`.

The site and the security rules deploy separately. After changing
`firestore.rules`, deploy them yourself:

```bash
npx firebase deploy --only firestore:rules
```

`npm run deploy` is an alternative that publishes the site to Firebase Hosting
(`https://<project-id>.web.app`) and deploys the rules in one go.

## Data model

```
users/{uid}                                   name, email, createdAt
users/{uid}/goals/{goalId}                    title, description, category,
                                              frequency ('daily', 'weekly' or 'once'),
                                              startDate, endDate, status, createdAt, updatedAt,
                                              timesPerWeek, coreSince, coreUntil, corePast?
users/{uid}/goals/{goalId}/progress/{date}    date, completedAt          (date = 'YYYY-MM-DD')
users/{uid}/groupMemberships/{groupId}        joinedAt                   (lists "my groups")
users/{uid}/rewardItems/{id}                  name, cost, days, startedOn, claims, createdAt
users/{uid}/dailyCheckins/{date}              date, note, done, missed, lessons, updatedAt
users/{uid}/counters/{id}                     name, mark, unit, step, target, period, since,
                                              days (date -> amount added that day)
users/{uid}/weeklyReviews/{monday}            weekStart, priorities, goodDays, missedDays,
                                              focusMinutes, updatedAt
users/{uid}/settings/tutorial                 seen
users/{uid}/settings/profile                  sex
users/{uid}/tasks/{id}                        title, date, top, done
users/{uid}/plans/{id}                        title, month, goalIds (its steps, which are goals),
                                              createdAt, endDate?, rewards?, claimed?,
                                              weekly, done (weekly steps of older plans)
users/{uid}/vision/{id}                       title, theme, planId (optional), createdAt
users/{uid}/periods/{start}                   start, end
users/{uid}/sessions/{id}                     date, label, goalId, minutes, createdAt
users/{uid}/stakes/settings                   reward, punishment, rewardEvery, since, updatedAt  (no longer used)
users/{uid}/stakeClaims/{kind}_{date}         kind, date, label, doneAt  (a claimed reward / done punishment)

groups/{groupId}                              name, code, ownerId, ownerName,
                                              startDate, endDate, createdAt
groups/{groupId}/members/{uid}                name, role, code, joinedAt
groups/{groupId}/goals/{goalId}               title, description, frequency, createdAt, updatedAt
groups/{groupId}/checkins/{goalId}_{date}_{uid}
                                              goalId, uid, name, date, note, completedAt
groups/{groupId}/cheers/{date}_{from}_{to}_{kind}
                                              from, fromName, to, kind, line, date
groups/{groupId}/stakes/settings              reward, punishment, need, since, earlier?, updatedAt
groups/{groupId}/stakeClaims/{uid}_{kind}_{date}
                                              uid, kind, date, label, doneAt
groupCodes/{CODE}                             groupId                    (lets a code find its group)
```

Categories and other allowed values are listed in both
[`src/utils/constants.js`](src/utils/constants.js) and `firestore.rules`. Keep them in sync.

## Project structure

```
src/
  components/  reusable UI pieces (goal cards, week/month views, forms, icons)
  pages/       one component per route
  hooks/       data loading and shared React logic
  services/    all Firebase Auth and Firestore calls
  context/     auth state shared across the app
  firebase/    Firebase initialization
  routes/      protected route handling
  utils/       dates, stats, validation and other plain helpers
public/        the icon and the demo: demo.html is a built copy of the app with made-up data, made by
               .claude/skills/acc-what-changes/build.mjs --demo (not edited by hand), and
               demo-mobile.html shows it in a phone frame
scripts/       one-off admin scripts (Firebase Admin SDK)
tests/         unit tests and Firestore security rules tests
```
