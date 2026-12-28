// Pure helpers for plans, the vision board, the period log and points.
import { addDays, parseDateKey, toDateKey } from './dates.js'

export const MAX_TOP_TASKS = 3
// All steps a big goal has ever had, finished ones too. Matches firestore.rules.
export const MAX_STEPS = 100
// The steps of a big goal, by how often you do them, and how many of each you can have
// at a time.
export const STEP_KINDS = {
  weekly: { heading: 'Each week', name: 'weekly', max: 5 },
  daily: { heading: 'Each day', name: 'daily', max: 3 },
  once: { heading: 'Just once', name: 'one-time', max: 5 },
}

// Ready-made steps, matched on words in the goal; the first match wins. Weekly ones
// say on how many days. There is no AI service: the app has no backend.
const SUGGESTIONS = [
  {
    words: /job|sde|interview|career/i,
    category: 'Career',
    month: 'Resume and applications',
    weekly: [['Apply to 10 companies', 1], ['Do 1 mock interview', 1]],
    daily: ['Solve 1 coding problem', '45 minutes of study'],
    once: ['Update the resume'],
  },
  {
    words: /fit|run|weight|health|strong|yoga|stretch|swim|gym/i,
    category: 'Fitness',
    month: 'Build the habit',
    weekly: [['Exercise', 3], ['Plan home meals', 1]],
    daily: ['10 minutes stretching'],
    once: ['Get the shoes and clothes ready'],
  },
  {
    words: /save|money|spend|shop|budget|buy|house|flat/i,
    category: 'Finance',
    month: 'Save the first amount',
    weekly: [['Cook dinner at home', 3], ['Order online on one day only', 1]],
    daily: ['Note what you spent'],
    once: ['Decide how much, and by when'],
  },
  {
    words: /kannada|english|spanish|french|german|hindi|language|speak/i,
    category: 'Learning',
    month: 'Learn the basics',
    weekly: [['1 conversation with a person', 1], ['Revise the week’s words', 1]],
    daily: ['15 minutes practice'],
    once: ['Pick a course or an app'],
  },
  {
    words: /learn|study|course|exam|play|read/i,
    category: 'Learning',
    month: 'Finish the first part',
    weekly: [['Finish one lesson', 2]],
    daily: ['15 minutes practice'],
    once: ['Pick a course, a book or a teacher'],
  },
]

const ANY_GOAL = {
  category: 'Personal',
  month: 'Take the first steps',
  weekly: [['One hour on it', 1]],
  daily: ['15 minutes on it'],
  once: ['Write down the first three steps'],
}

// `steps` holds a list of { text, times } for each of STEP_KINDS.
export function suggestSteps(title) {
  const { category, month, weekly, daily, once } = SUGGESTIONS.find(({ words }) => words.test(title)) ?? ANY_GOAL
  // Each step is listed among all your goals, so it names the one it serves.
  const named = (text, times = 1) => ({ text: `${title.trim()}: ${text}`.slice(0, 100), times })
  return {
    category,
    month,
    steps: {
      weekly: weekly.map(([text, times]) => named(text, times)),
      daily: daily.map((text) => named(text)),
      once: once.map((text) => named(text)),
    },
  }
}

// Rows for the plan form: the suggestions, then the steps you added yourself, which
// stay when you ask for suggestions again. Only as many are ticked as fit.
export function stepRows(suggested, rows, max) {
  const own = rows.filter((row) => row.own && row.text.trim())
  const room = max - own.filter((row) => row.on).length
  return [...suggested.map((step, index) => ({ ...step, on: index < room })), ...own]
}

// The ticked rows with a name, as steps: daily ones first, then weekly, then once.
export function pickedSteps(rows) {
  return ['daily', 'weekly', 'once'].flatMap((frequency) =>
    rows[frequency]
      .filter((row) => row.on && row.text.trim())
      .map((row) => ({ ...row, text: row.text.trim(), frequency })),
  )
}

// A big goal's steps in the order you gave them. They are saved last first, and one
// may have been deleted since.
export function stepsOf(plan, goals) {
  return [...plan.goalIds].reverse().flatMap((id) => goals.find((goal) => goal.id === id) ?? [])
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

// Each plan with its picture and how many of its steps are done: weekly ones this
// week, daily ones today, and one-time ones at all. `goals` are the steps that count
// now, `doneIds` those done. Cards made before plans and pictures were linked match by
// title. `loose` are the pictures with no plan.
export function joinBigGoals(plans, cards, goals, doneIds, weekKey) {
  const used = new Set()
  const bigGoals = plans.map((plan) => {
    const card =
      cards.find((item) => item.planId === plan.id) ??
      cards.find((item) => !item.planId && !used.has(item.id) && item.title === plan.title.slice(0, 60))
    if (card) used.add(card.id)
    const count = (frequency) => {
      const steps = goals.filter((goal) => goal.frequency === frequency && plan.goalIds.includes(goal.id))
      return { done: steps.filter((goal) => doneIds.has(goal.id)).length, total: steps.length }
    }
    // Older plans keep their weekly steps as texts.
    const week = count('weekly')
    return {
      plan,
      theme: card?.theme ?? suggestTheme(plan.title),
      cardId: card?.id ?? null,
      week: { done: week.done + (plan.done[weekKey]?.length ?? 0), total: week.total + plan.weekly.length },
      today: count('daily'),
      once: count('once'),
    }
  })
  return { bigGoals, loose: cards.filter((card) => !used.has(card.id)) }
}

// ['This week 2 of 3', 'Today 0 of 1']: the same numbers as on the big goal's own
// page, but at most two of them.
export function stepsDone({ week, today, once }) {
  return [['This week', week], ['Today', today], ['Just once', once]]
    .filter(([, { total }]) => total > 0)
    .slice(0, 2)
    .map(([label, { done, total }]) => `${label} ${done} of ${total}`)
}
