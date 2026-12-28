// Firestore goal → the values the goal form and `updateGoal` work with. Inputs need
// '' rather than null.
import { isInMinimum } from './minimum'

export function toFormValues(goal) {
  return {
    title: goal.title,
    description: goal.description,
    category: goal.category,
    frequency: goal.frequency,
    timesPerWeek: String(goal.timesPerWeek ?? 1),
    inMinimum: isInMinimum(goal),
    coreSince: goal.coreSince ?? null,
    coreUntil: goal.coreUntil ?? null,
    corePast: goal.corePast ?? [],
    startDate: goal.startDate,
    endDate: goal.endDate ?? '',
    status: goal.status,
  }
}
