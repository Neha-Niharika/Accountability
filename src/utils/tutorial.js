// The first-run tutorial. It opens once for a new account, and again only when
// there is something new to show.
//
// To announce a change, add a step with `since` one higher than any here.
// People who have seen the tutorial then get just the new steps.
export const STEPS = [
  {
    since: 1,
    title: 'Create a goal',
    text: 'Tap New goal on Home or Goals. Give it a name and a category, and choose daily, or weekly with the number of days.',
    link: ['/goals/new', 'Create a goal'],
  },
  {
    since: 1,
    title: 'Pick your daily minimum',
    text: 'Choose up to three daily goals you can do even on a bad day. Tick “Part of my daily minimum” on each. Only these keep your streak.',
    link: ['/goals', 'Open my goals'],
  },
  {
    since: 1,
    title: 'Tick it off',
    text: 'On Home, tap the circle beside a goal when you’ve done it. Forgot yesterday? Open the Week tab and tap that day.',
  },
  {
    since: 1,
    title: 'Count water and more',
    text: 'Further down Home, tap + each time you drink a glass. Add counters for problems, pages, savings and others.',
  },
  {
    since: 1,
    title: 'Keep your streak',
    text: 'A good day is one with your daily minimum done. Every 7 good days you earn a freeze, which covers a day you miss. You can hold two.',
  },
  {
    since: 1,
    title: 'Earn rewards',
    text: 'Add something you want and what it costs. It unlocks after a number of good days. A missed day with no freeze pushes it back 7 days.',
    link: ['/?view=rewards', 'Add a reward'],
  },
  {
    since: 1,
    title: 'Focus with the timer',
    text: 'Start a session and choose what you’re working on. 45 minutes on a goal ticks it for you.',
    link: ['/timer', 'Open the timer'],
  },
  {
    since: 1,
    title: 'Look back',
    text: 'From 7 pm, while the app is open, it asks what you did and what you missed. The Sunday review sums up your week.',
  },
  {
    since: 1,
    title: 'Bring friends',
    text: 'Create a group and share its code, or join with a friend’s code. You’ll see each other’s progress.',
    link: ['/groups', 'Open groups'],
  },
  {
    since: 2,
    title: 'Plan your days',
    text: 'Planner holds your to-dos by day, week and month. Star up to three for the day.',
    link: ['/planner', 'Open the planner'],
  },
  {
    since: 2,
    title: 'Break down a big goal',
    text: 'On Goals, choose New goal with a plan. You get steps for the month, each week and each day.',
    link: ['/plans/new', 'Make a plan'],
  },
  {
    since: 2,
    title: 'Your own corner',
    text: 'Me holds your Sunday review, vision board and private trackers. Sign out is there too.',
    link: ['/me', 'Open Me'],
  },
]

export const LATEST_VERSION = Math.max(...STEPS.map((step) => step.since))

// The steps someone who has seen version `seen` (0 for never) hasn't had yet.
export function stepsAfter(seen, steps = STEPS) {
  return steps.filter((step) => step.since > seen)
}
