// Pure helpers for plans, the vision board, the period log and points.
import { addDays, parseDateKey, toDateKey } from './dates.js'

export const MAX_TOP_TASKS = 3
export const MAX_WEEK_STEPS = 5

// Ready-made steps, matched on words in the goal. There is no AI service: the
// app has no backend.
const SUGGESTIONS = [
  [/job|sde|interview|career/i, 'Career', 'Resume and applications', ['Apply to 10 companies', 'Do 1 mock interview'], ['Solve 1 coding problem', '45 minutes of study']],
  [/fit|run|weight|health|strong|yoga|stretch/i, 'Fitness', 'Build the habit', ['Move 3 times', 'Plan home meals'], ['10 minutes stretching']],
  [/save|money|spend|shop|budget/i, 'Finance', 'Save the first amount', ['Cook 3 dinners', 'One online order day only'], ['Note what you spent']],
  [/kannada|english|language|speak|learn/i, 'Learning', 'Learn the basics', ['1 conversation with a person', 'Revise the week’s words'], ['15 minutes practice']],
]

export function suggestSteps(title) {
  const found = SUGGESTIONS.find(([words]) => words.test(title))
  const [, category, month, weekly, daily] =
    found ?? [null, 'Personal', 'First month: build the habit', ['Do it 3 times', 'Review on Sunday'], ['15 minutes on it']]
  // A daily step is listed among all your goals, so it names the one it serves.
  return { category, month, weekly, daily: daily.map((step) => `${title.trim()}: ${step}`.slice(0, 100)) }
}

// The order matches the pictures in components/VisionArt.jsx.
export const VISION_THEMES = [
  { words: /job|sde|interview|career|offer|work|promot/i, line: 'Every application is a door.' },
  { words: /fit|strong|run|health|gym|yoga|rest|weight|move/i, line: 'Stronger than last week.' },
  { words: /trip|travel|beach|holiday|vacation/i, line: 'Somewhere new is waiting.' },
  { words: /english|kannada|speak|language|learn|read/i, line: 'One new word at a time.' },
  { words: /save|money|fund|budget|rich|house|flat/i, line: 'Small amounts, big freedom.' },
  { words: /friend|family|people|connect|party/i, line: 'People make it matter.' },
  { words: /cook|food|meal|kitchen|home/i, line: 'Good food, made by you.' },
  { words: /./, line: 'Picture it, then do today’s step.' },
]

export function suggestTheme(title) {
  const index = VISION_THEMES.findIndex((theme) => theme.words.test(title))
  return index === -1 ? VISION_THEMES.length - 1 : index
}

const dayNumber = (key) => Math.round(Date.UTC(...key.split('-').map((part, i) => Number(part) - (i === 1 ? 1 : 0))) / 864e5)
const addKey = (key, days) => toDateKey(addDays(parseDateKey(key), days))

// Next start = last start + the average of up to 6 recent cycles. A gap over 60
// days is most likely a period that was never entered, so it is left out.
export function estimatePeriod(periods) {
  const starts = periods.map((period) => period.start).sort()
  if (starts.length === 0) return null
  const gaps = starts
    .slice(1)
    .map((start, i) => dayNumber(start) - dayNumber(starts[i]))
    .filter((gap) => gap >= 15 && gap <= 60)
    .slice(-6)
  const length = gaps.length ? Math.round(gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length) : 28
  const last = starts[starts.length - 1]
  const spread = gaps.length > 1
  return {
    next: addKey(last, length),
    length,
    cycles: gaps.length,
    from: addKey(last, spread ? Math.min(...gaps) : length - 3),
    to: addKey(last, spread ? Math.max(...gaps) : length + 3),
  }
}

// What is wrong with a new period entry, or ''.
export function periodError(from, to, periods, todayKey) {
  if (!from) return 'Choose the first day.'
  const earliest = addKey(todayKey, -365)
  if (from < earliest || to > todayKey) return 'Pick days within the past 12 months, up to today.'
  if (to < from) return 'The last day can’t be before the first.'
  if (dayNumber(to) - dayNumber(from) > 13) return 'That is over 14 days. Check the dates.'
  if (periods.some((period) => from <= period.end && to >= period.start)) return 'These days overlap a period you already added.'
  return ''
}

// 20 points for each good day; a level every 100 points.
export function pointsFor(goodDays) {
  const points = goodDays * 20
  return { points, level: 1 + Math.floor(points / 100) }
}

// Each member's share of the group's check-ins so far this week, best first.
export function weekRanking(goals, members, checkins, dayKeys) {
  // Only days the goal was running: a group that started today isn't behind.
  const daysFor = (goal) =>
    dayKeys.filter((key) => key >= (goal.startDate ?? key) && (!goal.endDate || key <= goal.endDate))
  const possible = goals.reduce((sum, goal) => {
    const days = daysFor(goal).length
    return sum + (goal.frequency === 'weekly' ? Math.min(days, 1) : days)
  }, 0)
  return members
    .map((member) => {
      const mine = checkins.filter((checkin) => checkin.uid === member.id)
      const done = goals.reduce((sum, goal) => {
        const running = daysFor(goal)
        const days = mine.filter((checkin) => checkin.goalId === goal.id && running.includes(checkin.date)).length
        return sum + (goal.frequency === 'weekly' ? Math.min(days, 1) : days)
      }, 0)
      return { id: member.id, name: member.name, percent: possible ? Math.round((done / possible) * 100) : 0 }
    })
    .sort((a, b) => b.percent - a.percent || a.name.localeCompare(b.name))
}

// Each plan with its picture and this week's progress: weekly steps ticked plus
// daily steps done today. Cards made before plans and pictures were linked
// match by title. `loose` are the pictures with no plan.
export function joinBigGoals(plans, cards, dailyIds, doneToday, weekKey) {
  const used = new Set()
  const bigGoals = plans.map((plan) => {
    const card =
      cards.find((item) => item.planId === plan.id) ??
      cards.find((item) => !item.planId && !used.has(item.id) && item.title === plan.title.slice(0, 60))
    if (card) used.add(card.id)
    const daily = plan.goalIds.filter((id) => dailyIds.includes(id))
    return {
      plan,
      theme: card?.theme ?? suggestTheme(plan.title),
      cardId: card?.id ?? null,
      done: (plan.done[weekKey]?.length ?? 0) + daily.filter((id) => doneToday.has(id)).length,
      total: plan.weekly.length + daily.length,
    }
  })
  return { bigGoals, loose: cards.filter((card) => !used.has(card.id)) }
}
