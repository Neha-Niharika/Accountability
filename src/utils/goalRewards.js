// Rewards on the way to a big goal: one each at 25, 50, 75 and 100 percent.
// Progress is the steps done out of every step between the day the plan was
// made and its end date.
import { addDays, parseDateKey, startOfWeek, toDateKey } from './dates.js'
import { periodStats } from './stats.js'

export const REWARD_MARKS = [25, 50, 75, 100]

// Whole percent, rounded down so 100 really means everything. Null until the
// plan has an end date. `goals` are the plan's steps that still exist;
// `doneDatesByGoal` must cover the week of `startKey` up to today.
export function planProgress(plan, goals, doneDatesByGoal, startKey) {
  const endKey = plan.endDate
  if (!endKey || endKey < startKey) return null
  let total = 0
  let done = 0

  // Older plans keep their weekly steps as texts. Every week the plan touches
  // counts all of them.
  for (let monday = startOfWeek(parseDateKey(startKey)); toDateKey(monday) <= endKey; monday = addDays(monday, 7)) {
    total += plan.weekly.length
    const ticked = plan.done[toDateKey(monday)] ?? []
    done += new Set(ticked.filter((index) => index < plan.weekly.length)).size
  }

  // Up to the end date, not only up to today: that is the whole way.
  for (const goal of goals) {
    if (goal.frequency === 'once') {
      total += 1
      done += goal.status === 'completed' ? 1 : 0
      continue
    }
    const stats = periodStats(goal, doneDatesByGoal.get(goal.id) ?? new Set(), startKey, endKey, endKey)
    total += stats.due
    done += stats.done
  }

  return total ? Math.floor((done * 100) / total) : 0
}
