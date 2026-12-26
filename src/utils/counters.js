// Counter goals: built up by tapping, one step at a time, like glasses of water.
// They don't affect the streak. The count starts again each day, week or month.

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

export function periodKeyFor(period, todayKey, weekStartKey) {
  if (period === 'week') return weekStartKey
  if (period === 'month') return todayKey.slice(0, 7)
  return todayKey
}

// A count saved for an earlier day, week or month no longer applies.
export function countNow(counter, todayKey, weekStartKey) {
  return counter.periodKey === periodKeyFor(counter.period, todayKey, weekStartKey) ? counter.count : 0
}

export function amountText({ unit, target }, count) {
  if (unit === 'ml') return `${(count / 1000).toFixed(2)} of ${target / 1000} L`
  if (unit === '₹') return `₹${count} of ₹${target}`
  return `${count} of ${target} ${unit}`
}
