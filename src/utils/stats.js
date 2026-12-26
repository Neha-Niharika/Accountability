// Week and month statistics. Pure functions (no React, no Firestore), so they
// are easy to unit test: see tests/stats.test.js.
//
// The '.js' extensions let Node's test runner import this file directly;
// Vite is happy either way.
import { addDays, dateKeysBetween, parseDateKey, startOfWeek, toDateKey } from './dates.js'
import { isCoreOn } from './minimum.js'
import { isWeekMet } from './progress.js'

function maxKey(a, b) {
  return a > b ? a : b
}

function minKey(a, b) {
  return a < b ? a : b
}

// Does the goal's start–end range overlap the period at all?
export function isGoalInRange(goal, fromKey, toKey) {
  return goal.startDate <= toKey && (!goal.endDate || goal.endDate >= fromKey)
}

// The part of the period the goal can be judged on: inside its own dates and
// not in the future. Null when there is no such day.
function trackableRange(goal, fromKey, toKey, todayKey) {
  const start = maxKey(fromKey, goal.startDate)
  let end = minKey(toKey, todayKey)
  if (goal.endDate) end = minKey(end, goal.endDate)
  return start <= end ? { start, end } : null
}

// How many times the goal was due in the period, and how many of those were done.
// Daily goals: one per day. Weekly goals: one per Monday–Sunday week, done once
// enough days of that week have a record (so pass `doneDates` covering whole weeks).
export function periodStats(goal, doneDates, fromKey, toKey, todayKey) {
  const range = trackableRange(goal, fromKey, toKey, todayKey)
  if (!range) return { due: 0, done: 0 }

  if (goal.frequency === 'weekly') {
    let due = 0
    let done = 0
    for (let monday = startOfWeek(parseDateKey(range.start)); toDateKey(monday) <= range.end; monday = addDays(monday, 7)) {
      const weekStart = toDateKey(monday)
      const weekEnd = toDateKey(addDays(monday, 6))
      due += 1
      if (isWeekMet(goal, doneDates, weekStart, weekEnd)) done += 1
    }
    return { due, done }
  }

  const days = dateKeysBetween(range.start, range.end)
  return { due: days.length, done: days.filter((date) => doneDates.has(date)).length }
}

// For the month heatmap: of the daily goals due on this date, how many were done.
export function dayCompletion(goals, doneDatesByGoal, dateKey) {
  const dueGoals = goals.filter(
    (goal) => goal.frequency === 'daily' && isGoalInRange(goal, dateKey, dateKey),
  )
  const done = dueGoals.filter((goal) => doneDatesByGoal.get(goal.id)?.has(dateKey)).length
  return { due: dueGoals.length, done }
}

// Heatmap shade for one day: 0 = none done … 3 = all done. Needs due > 0.
export function shadeLevel({ due, done }) {
  if (done === 0) return 0
  if (done === due) return 3
  return done / due < 0.5 ? 1 : 2
}

// Everything due from each goal's own start date up to today, and how much of
// it was done. Used for a group member's overall score.
export function sinceStartStats(goals, doneDatesByGoal, todayKey) {
  let due = 0
  let done = 0
  for (const goal of goals) {
    const stats = periodStats(goal, doneDatesByGoal.get(goal.id) ?? new Set(), goal.startDate, todayKey, todayKey)
    due += stats.due
    done += stats.done
  }
  return { due, done }
}

// Streaks of good days. A day is good when at least `percentNeeded` of the
// daily goals due that day are done (100 for personal goals, 80 for groups).
// If some of them were in the daily minimum that day, only those count.
// A day with no daily goals due is skipped: it neither extends nor breaks a
// streak. Today is still in progress, so an unfinished today is skipped too.
//
// With `rewardEvery` set, also returns the events rewards and punishments
// hang on: a reward every `rewardEvery` streak days, and a punishment when a
// missed day breaks a streak. Each event is { kind, date }.
//
// With `freezesFrom` set, every 7 good days from then earn a freeze (at most 2
// are held). A missed day uses one up: the streak neither grows nor breaks.
//
// Returns { current, best, streakDays, events, freezes, goodDays, missedDays }:
// `streakDays` holds the dates that belong to a run of two or more good days,
// for marking on the heatmap. `missedDays` are the misses no freeze covered.
export function streakStats(goals, doneDatesByGoal, todayKey, { percentNeeded = 100, rewardEvery = 0, freezesFrom = null } = {}) {
  const dailyGoals = goals.filter((goal) => goal.frequency === 'daily')
  const events = []
  const goodDays = []
  const missedDays = []
  let freezes = 0
  let towardsFreeze = 0
  if (dailyGoals.length === 0) {
    return { current: 0, best: 0, streakDays: new Set(), events, freezes, goodDays, missedDays }
  }

  const firstKey = dailyGoals.map((goal) => goal.startDate).reduce(minKey)
  let run = []
  let best = 0
  const streakDays = new Set()

  function endRun() {
    best = Math.max(best, run.length)
    if (run.length >= 2) run.forEach((dateKey) => streakDays.add(dateKey))
    run = []
  }

  for (const dateKey of dateKeysBetween(firstKey, todayKey)) {
    const core = dailyGoals.filter((goal) => isCoreOn(goal, dateKey) && isGoalInRange(goal, dateKey, dateKey))
    const { due, done } = dayCompletion(core.length > 0 ? core : dailyGoals, doneDatesByGoal, dateKey)
    if (due === 0) continue
    // Whole numbers only: 4 of 5 is exactly 80%, with no rounding surprises.
    if (done * 100 >= due * percentNeeded) {
      run.push(dateKey)
      goodDays.push(dateKey)
      if (freezesFrom && dateKey >= freezesFrom && ++towardsFreeze === 7) {
        towardsFreeze = 0
        freezes = Math.min(2, freezes + 1)
      }
      if (rewardEvery > 0 && run.length % rewardEvery === 0) events.push({ kind: 'reward', date: dateKey })
    } else if (dateKey !== todayKey) {
      if (freezesFrom && dateKey >= freezesFrom && freezes > 0) {
        freezes -= 1
        continue
      }
      missedDays.push(dateKey)
      if (run.length > 0) events.push({ kind: 'punishment', date: dateKey })
      endRun()
    }
  }
  const current = run.length
  endRun()

  return { current, best, streakDays, events, freezes, goodDays, missedDays }
}

// The streak events a reward and punishment apply to, newest first: those on
// or after the day they were set. A reward or punishment left empty has none.
export function stakeEvents(stakes, events) {
  if (!stakes) return []
  return events.filter((event) => event.date >= stakes.since && stakes[event.kind]).reverse()
}

// One goal's own streak, counted from its start date up to today. Daily goals
// count days in a row done; weekly goals count Monday–Sunday weeks in a row
// done often enough. The day or week still in progress never breaks a
// streak: it only adds to it once it's done.
// Returns { current, best, unit, doneNow }: `doneNow` says whether today (or
// this week, for weekly goals) is already done.
export function goalStreak(goal, doneDates, todayKey) {
  if (goal.frequency !== 'weekly') {
    const { current, best } = streakStats([goal], new Map([[goal.id, doneDates]]), todayKey)
    return { current, best, unit: 'day', doneNow: doneDates.has(todayKey) }
  }

  const range = trackableRange(goal, goal.startDate, todayKey, todayKey)
  let run = 0
  let best = 0
  let doneNow = false
  if (range) {
    for (let monday = startOfWeek(parseDateKey(range.start)); toDateKey(monday) <= range.end; monday = addDays(monday, 7)) {
      const weekStart = toDateKey(monday)
      const weekEnd = toDateKey(addDays(monday, 6))
      const done = isWeekMet(goal, doneDates, weekStart, weekEnd)
      const inProgress = weekEnd >= todayKey
      if (inProgress) doneNow = done
      if (done) {
        run += 1
        best = Math.max(best, run)
      } else if (!inProgress) {
        run = 0
      }
    }
  }
  return { current: run, best, unit: 'week', doneNow }
}

// Streak lengths worth celebrating, so there's always a next one to aim for.
const MILESTONES = { day: [3, 7, 14, 21, 30, 50, 75, 100, 150, 200, 365], week: [2, 4, 8, 12, 26, 52] }

// The next milestone above `current`; past the last one, every further 365 days or 52 weeks.
export function nextMilestone(current, unit) {
  const steps = MILESTONES[unit]
  const next = steps.find((step) => step > current)
  if (next) return next
  const every = steps[steps.length - 1]
  return (Math.floor(current / every) + 1) * every
}
