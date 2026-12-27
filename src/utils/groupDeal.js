// The group's shared deal, judged one Monday–Sunday week at a time: if every
// member does at least `need` percent of the week's check-ins, all of them get
// the reward; if anyone falls short, all of them get the punishment.
import { addDays, parseDateKey, startOfWeek, toDateKey } from './dates.js'

// No week before this one is judged, so deals saved under the old streak rules
// don't suddenly owe punishments for the past.
export const WEEKLY_DEAL_FROM = '2026-12-28'
const MAX_PAST_WEEKS = 8

const addKey = (key, days) => toDateKey(addDays(parseDateKey(key), days))
// Firestore timestamps; a goal added a moment ago has none yet.
const dayOf = (timestamp, fallback) => (timestamp?.toDate ? toDateKey(timestamp.toDate()) : fallback)

export const weekStartOf = (dateKey) => toDateKey(startOfWeek(parseDateKey(dateKey)))

// One week's result. A goal counts from the day it was added and a member from
// the day they joined; a member with nothing to do that week is left out.
export function weekResult(goals, members, checkins, mondayKey, need, todayKey) {
  const week = Array.from({ length: 7 }, (_, i) => addKey(mondayKey, i))
  const done = new Set(checkins.map((checkin) => `${checkin.goalId}|${checkin.uid}|${checkin.date}`))

  const rows = members.flatMap((member) => {
    const joined = dayOf(member.joinedAt, '')
    let possible = 0
    let count = 0
    for (const goal of goals) {
      const added = dayOf(goal.createdAt, todayKey)
      const days = week.filter(
        (key) => key >= goal.startDate && (!goal.endDate || key <= goal.endDate) && key >= joined && key >= added,
      )
      const ticked = days.filter((key) => done.has(`${goal.id}|${member.id}|${key}`)).length
      const weekly = goal.frequency === 'weekly'
      possible += weekly ? Math.min(days.length, 1) : days.length
      count += weekly ? Math.min(ticked, 1) : ticked
    }
    if (possible === 0) return []
    // Whole numbers only: 4 of 5 is exactly 80%, with no rounding surprises.
    return [{ id: member.id, name: member.name, percent: Math.floor((count * 100) / possible), met: count * 100 >= possible * need }]
  })

  const short = rows.filter((row) => !row.met)
  return { rows, short, won: rows.length > 0 && short.length === 0 }
}

// Is the week ending on `sundayKey` one the deal applies to?
export function isJudged(stakes, sundayKey) {
  return Boolean(stakes) && sundayKey >= stakes.since && sundayKey >= WEEKLY_DEAL_FROM
}

// The pass mark in force in the week starting `mondayKey`. `stakes.earlier`
// maps the Monday of each change to the mark used before it.
export function needFor(stakes, mondayKey) {
  const later = Object.keys(stakes.earlier ?? {})
    .filter((changed) => changed > mondayKey)
    .sort()[0]
  const mark = later && stakes.earlier[later]
  // The rules don't check these values, so a broken one must not break the page.
  return Number.isInteger(mark) && mark >= 1 && mark <= 100 ? mark : stakes.need
}

// The `earlier` map to save when the mark changes from `previous.need` to
// `need` during the week starting `mondayKey`.
export function earlierNeeds(previous, need, mondayKey) {
  const earlier = { ...previous?.earlier }
  const before = previous ? (previous.need ?? need) : need
  // A second change in the same week keeps the mark from before the first.
  if (before !== need && !(mondayKey in earlier)) earlier[mondayKey] = before
  return earlier
}

// Finished weeks, newest first, as { date: <its Sunday>, kind, need, short }. A week
// that earns something the deal leaves empty is skipped.
export function pastWeeks(goals, members, checkins, stakes, todayKey) {
  const results = []
  for (let monday = addKey(weekStartOf(todayKey), -7); results.length < MAX_PAST_WEEKS; monday = addKey(monday, -7)) {
    const sunday = addKey(monday, 6)
    if (!isJudged(stakes, sunday)) break
    const need = needFor(stakes, monday)
    const result = weekResult(goals, members, checkins, monday, need, todayKey)
    const kind = result.won ? 'reward' : 'punishment'
    if (result.rows.length > 0 && stakes[kind]) results.push({ date: sunday, kind, need, short: result.short })
  }
  return results
}
