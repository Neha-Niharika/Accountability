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

// A one-time goal finished since `date` (a Date), by its tick or with "Finish this goal".
export function isFinishedSince(goal, date) {
  return goal.frequency === 'once' && goal.status === 'completed' && goal.updatedAt >= date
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
  // Something you do once is finished by its tick, so it is done for good.
  if (goal.frequency === 'once') return goal.status === 'completed'
  if (goal.frequency === 'weekly') {
    // Records can't be in the future, so today is as good as the week's end.
    const weekEndKey = toDateKey(addDays(parseDateKey(weekStartKey), 6))
    return isWeekMet(goal, doneDates, weekStartKey, weekEndKey)
  }
  return doneDates.has(todayKey)
}

// Is today the last chance to still meet a weekly goal this week? False while
// there is room on later days, and once it can't be met anyway.
export function isNeededToday(goal, doneDates, todayKey, weekStartKey) {
  const weekEndKey = toDateKey(addDays(parseDateKey(weekStartKey), 6))
  const from = goal.startDate > weekStartKey ? goal.startDate : weekStartKey
  const to = goal.endDate && goal.endDate < weekEndKey ? goal.endDate : weekEndKey
  if (todayKey < from || todayKey > to) return false
  const running = dateKeysBetween(from, to).length
  const needed = Math.max(1, Math.min(goal.timesPerWeek ?? 1, running))
  const before = [...doneDates].filter((date) => date >= weekStartKey && date < todayKey).length
  return needed - before === dateKeysBetween(todayKey, to).length
}

export function completionPercent(done, total) {
  return total === 0 ? 0 : Math.round((done / total) * 100)
}
