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
    title: 'Tick it off',
    text: 'On Home, tap the circle beside a goal when you’ve done it. Forgot yesterday? Open the Week tab and tap that day.',
  },
  {
    since: 3,
    title: 'Check in each evening',
    text: 'Open the app after 7 pm and it asks how your day went. Mark each goal as achieved, still to do or missed. For each miss pick a reason, then write one thing you’ll do differently tomorrow.',
  },
  {
    since: 1,
    title: 'Keep your streak',
    text: 'Tick “Part of my daily minimum” on up to three daily goals, and only those keep your streak. Every 7 good days earns a freeze for a day you miss.',
  },
  {
    since: 1,
    title: 'Earn rewards',
    text: 'Add something you want and what it costs. It unlocks after a number of good days. A missed day with no freeze pushes it back 7 days.',
    link: ['/?view=rewards', 'Add a reward'],
  },
  {
    since: 4,
    title: 'Plan a big goal',
    text: 'On Goals, tap New goal with a plan. Keep the suggested steps, change them or add your own. Each step becomes a goal, so it is in your list and on Home too. Edit steps on its page changes them later.',
    link: ['/plans/new', 'Plan a big goal'],
  },
  {
    since: 2,
    title: 'Rewards on big goals and groups',
    text: 'Open a big goal to set an end date and a reward at 25, 50, 75 and 100 percent. In a group, the reward is shared: everyone must reach the week’s mark, or everyone gets the punishment.',
    link: ['/goals', 'Open my goals'],
  },
]

export const LATEST_VERSION = Math.max(...STEPS.map((step) => step.since))

// The steps someone who has seen version `seen` (0 for never) hasn't had yet.
export function stepsAfter(seen, steps = STEPS) {
  return steps.filter((step) => step.since > seen)
}
