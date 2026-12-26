// Rules for "what counts as done today". Dates are 'YYYY-MM-DD' strings,
// which compare correctly with < and >.
import { addDays, dateKeysBetween, parseDateKey, toDateKey } from './dates.js'

// An active goal is due on a date that falls between its start and end dates.
export function isGoalDueOn(goal, dateKey) {
  return (
    goal.status === 'active' &&
    goal.startDate <= dateKey &&
    (!goal.endDate || dateKey <= goal.endDate)
  )
}

// How many different days of one week have a record.
export function weekCount(doneDates, weekStartKey, weekEndKey) {
  return [...doneDates].filter((date) => date >= weekStartKey && date <= weekEndKey).length
}

// Has a weekly goal been done often enough that week? Usually `timesPerWeek`
// days (once if unset), but never more days than the goal was running that week.
export function isWeekMet(goal, doneDates, weekStartKey, weekEndKey) {
  const from = goal.startDate > weekStartKey ? goal.startDate : weekStartKey
  const to = goal.endDate && goal.endDate < weekEndKey ? goal.endDate : weekEndKey
  const daysRunning = from <= to ? dateKeysBetween(from, to).length : 0
  const needed = Math.max(1, Math.min(goal.timesPerWeek ?? 1, daysRunning))
  return weekCount(doneDates, weekStartKey, weekEndKey) >= needed
}

// Daily goals need a record for today. Weekly goals need enough days from
// Monday (weekStartKey) to today.
export function isDoneForPeriod(goal, doneDates, todayKey, weekStartKey) {
  if (goal.frequency === 'weekly') {
    // Records can't be in the future, so today is as good as the week's end.
    const weekEndKey = toDateKey(addDays(parseDateKey(weekStartKey), 6))
    return isWeekMet(goal, doneDates, weekStartKey, weekEndKey)
  }
  return doneDates.has(todayKey)
}

export function completionPercent(done, total) {
  return total === 0 ? 0 : Math.round((done / total) * 100)
}
