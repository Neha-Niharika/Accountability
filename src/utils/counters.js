// Counter goals: built up by tapping, one step at a time, like glasses of water.
// They are daily goals you can see in Week, Month, the check-in and the Sunday
// review, but they don't affect the streak.
//
// A counter keeps `days`, the amount added on each date. A weekly or monthly
// counter's total is the sum of its days.
import { addDays, dateKeysBetween, parseDateKey, startOfWeek, toDateKey } from './dates.js'

export const WATER_ID = 'water'

// The id is also the document id, so a counter can't be added twice.
export const COUNTERS = [
  { id: WATER_ID, name: 'Drink at least 3 L of water', mark: '💧', unit: 'ml', step: 250, target: 3000, period: 'day' },
  { id: 'problems', name: 'Coding problems', mark: '💻', unit: 'problems', step: 1, target: 2, period: 'day' },
  { id: 'applications', name: 'Job applications', mark: '📨', unit: 'applications', step: 1, target: 10, period: 'week' },
  { id: 'pages', name: 'Pages read', mark: '📖', unit: 'pages', step: 5, target: 20, period: 'day' },
  { id: 'kannada', name: 'Kannada words', mark: '🗣️', unit: 'words', step: 1, target: 5, period: 'day' },
  { id: 'savings', name: 'Money saved', mark: '🐷', unit: '₹', step: 500, target: 10000, period: 'month' },
  { id: 'friends', name: 'Friends contacted', mark: '👋', unit: 'friends', step: 1, target: 2, period: 'week' },
]

export const PERIOD_LABELS = { day: 'today', week: 'this week', month: 'this month' }

export function newCounter(template, todayKey) {
  return { ...template, since: todayKey, days: {} }
}

// Your counters in a fixed order. Water is always there, even before its first glass.
export function listCounters(saved, todayKey) {
  const byId = new Map(saved.map((counter) => [counter.id, counter]))
  return COUNTERS.filter((template) => template.id === WATER_ID || byId.has(template.id)).map(
    (template) => byId.get(template.id) ?? newCounter(template, todayKey),
  )
}

export function countOn(counter, dateKey) {
  return counter.days?.[dateKey] ?? 0
}

// The amount for the day, week or month that `dateKey` falls in.
export function periodTotal(counter, dateKey) {
  if (counter.period === 'day') return countOn(counter, dateKey)
  if (counter.period === 'week') {
    const monday = startOfWeek(parseDateKey(dateKey))
    return dateKeysBetween(toDateKey(monday), toDateKey(addDays(monday, 6))).reduce(
      (sum, key) => sum + countOn(counter, key),
      0,
    )
  }
  const month = dateKey.slice(0, 7)
  return Object.entries(counter.days ?? {})
    .filter(([key]) => key.startsWith(month))
    .reduce((sum, [, amount]) => sum + amount, 0)
}

// A daily counter is met when it reaches its target. A weekly or monthly one
// only shows on which days something was added.
export function isMetOn(counter, dateKey) {
  return counter.period === 'day' ? countOn(counter, dateKey) >= counter.target : countOn(counter, dateKey) > 0
}

// Only past days since it was added can be missed, and only for daily counters.
export function isMissedOn(counter, dateKey, todayKey) {
  return counter.period === 'day' && dateKey >= counter.since && dateKey < todayKey && !isMetOn(counter, dateKey)
}

export function amountText({ unit, target }, count) {
  if (unit === 'ml') return `${(count / 1000).toFixed(2)} of ${target / 1000} L`
  if (unit === '₹') return `₹${count} of ₹${target}`
  return `${count} of ${target} ${unit}`
}
