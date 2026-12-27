// Rewards on the way to a big goal: one each at 25, 50, 75 and 100 percent.
// Progress is the steps done out of every step between the day the plan was
// made and its end date.
import { addDays, dateKeysBetween, parseDateKey, startOfWeek, toDateKey } from './dates.js'

export const REWARD_MARKS = [25, 50, 75, 100]

// Whole percent, rounded down so 100 really means everything. Null until the
// plan has an end date. `dailyGoals` are the plan's daily steps that still
// exist; `doneDatesByGoal` must cover `startKey` to today.
export function planProgress(plan, dailyGoals, doneDatesByGoal, startKey) {
  const endKey = plan.endDate
  if (!endKey || endKey < startKey) return null
  let total = 0
  let done = 0

  // Every week the plan touches counts all of its weekly steps.
  for (let monday = startOfWeek(parseDateKey(startKey)); toDateKey(monday) <= endKey; monday = addDays(monday, 7)) {
    total += plan.weekly.length
    const ticked = plan.done[toDateKey(monday)] ?? []
    done += new Set(ticked.filter((index) => index < plan.weekly.length)).size
  }

  for (const goal of dailyGoals) {
    const from = goal.startDate > startKey ? goal.startDate : startKey
    const to = goal.endDate && goal.endDate < endKey ? goal.endDate : endKey
    if (from > to) continue
    const days = dateKeysBetween(from, to)
    total += days.length
    done += days.filter((date) => doneDatesByGoal.get(goal.id)?.has(date)).length
  }

  return total ? Math.floor((done * 100) / total) : 0
}
