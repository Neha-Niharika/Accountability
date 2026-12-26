// Rewards earned by good days. Pure functions, no React or Firestore.
//
// A good day is one that counts for the streak (the daily minimum done). A
// missed day that no freeze covers pushes a reward further away.

// Freezes start on this day, so streaks from before it don't change.
export const FREEZES_FROM = '2026-12-26'
export const PUSH_DAYS = 7

// [highest cost in rupees, fewest good days, most good days]
export const BANDS = [
  [200, 8, 12],
  [500, 13, 18],
  [1500, 19, 30],
  [5000, 35, 50],
  [Infinity, 60, 90],
]

export function bandFor(cost) {
  return BANDS.find(([limit]) => cost <= limit)
}

// The number of good days a reward needs, drawn once from its cost band.
export function drawDays(cost, random = Math.random) {
  const [, min, max] = bandFor(cost)
  return min + Math.floor(random() * (max - min + 1))
}

// How far along one reward is. Days are walked in order and counting stops once
// it is earned, so a later miss never takes an earned reward away.
// Returns { done, target, toGo, pushed } (`pushed` is in days).
export function rewardProgress(reward, goodDays, missedDays) {
  const days = [...goodDays.map((date) => [date, true]), ...missedDays.map((date) => [date, false])]
    .filter(([date]) => date >= reward.startedOn)
    .sort(([a], [b]) => a.localeCompare(b))
  let done = 0
  let pushed = 0
  for (const [, good] of days) {
    if (done >= reward.days + pushed) break
    if (good) done += 1
    else pushed += PUSH_DAYS
  }
  const target = reward.days + pushed
  return { done, target, toGo: Math.max(0, target - done), pushed }
}

// The reward to talk about: the one closest to being earned, cheapest first.
export function nearestReward(rewards, goodDays, missedDays) {
  return (
    rewards
      .map((reward) => ({ reward, ...rewardProgress(reward, goodDays, missedDays) }))
      .sort((a, b) => a.toGo - b.toGo || a.reward.cost - b.reward.cost)[0] ?? null
  )
}
