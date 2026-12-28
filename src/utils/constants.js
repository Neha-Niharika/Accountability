// Allowed values for goal fields. firestore.rules has the same lists,
// so keep both in sync when adding a category.
export const GOAL_CATEGORIES = [
  'Health',
  'Fitness',
  'Learning',
  'Career',
  'Finance',
  'Mindfulness',
  'Personal',
  'Other',
]

export const FREQUENCY_LABELS = {
  daily: 'Daily',
  weekly: 'Weekly',
}

// 'Daily', 'Weekly' or, for weekly goals done on several days, '3× a week'. A step
// of a big goal can also be done just once.
export function frequencyLabel(goal) {
  if (goal.frequency === 'once') return 'Once'
  if (goal.frequency === 'weekly' && goal.timesPerWeek > 1) return `${goal.timesPerWeek}× a week`
  return FREQUENCY_LABELS[goal.frequency]
}

// "Finished" is the end of a goal. "Completed" on Home is only today's part of it.
export const STATUS_LABELS = {
  active: 'Active',
  completed: 'Finished',
}

// One-tap suggestions in the rewards and punishments form. Anything else can be typed.
export const SAMPLE_REWARDS = ['Eat out', 'Hot chocolate', 'Shopping', 'Spa day']

export const SAMPLE_PUNISHMENTS = ['Skip tea for 7 days', 'Skip Instagram for 7 days', 'Put 500 rupees in piggy bank']

// The share of the week's check-ins everyone in a group must reach, unless the
// owner picks another.
export const GROUP_PERCENT_NEEDED = 80
