// Your big goals (plans) joined with their pictures and today's progress, plus
// the pictures that have no plan yet.
import { getPlans, getVision } from '../services/personalService'
import { joinBigGoals } from '../utils/planning'
import { isDoneForPeriod, isGoalDueOn } from '../utils/progress'
import { useLoad } from './useLoad'
import { useProgressRange } from './useProgressRange'

export function useBigGoals(uid, goals, todayKey, weekKey) {
  const { data, setData, loading, error } = useLoad(
    `big-goals|${uid}`,
    async () => {
      const [plans, cards] = await Promise.all([getPlans(uid), getVision(uid)])
      return { plans, cards }
    },
    { plans: [], cards: [] },
  )
  // The steps that count now. A plan may still list a goal that has since been
  // deleted or finished; a one-time step is finished by its tick, so it stays.
  const steps = goals.filter(
    (goal) =>
      data.plans.some((plan) => plan.goalIds.includes(goal.id)) && (goal.frequency === 'once' || isGoalDueOn(goal, todayKey)),
  )
  const repeating = steps.filter((goal) => goal.frequency !== 'once')
  const progress = useProgressRange(uid, repeating.map((goal) => goal.id), weekKey, todayKey)
  const isDone = (goal) => isDoneForPeriod(goal, progress.doneDatesByGoal.get(goal.id) ?? new Set(), todayKey, weekKey)
  const doneIds = new Set(steps.filter(isDone).map((goal) => goal.id))

  const setCards = (update) => setData((previous) => ({ ...previous, cards: update(previous.cards) }))

  return {
    ...joinBigGoals(data.plans, data.cards, steps, doneIds, weekKey),
    setCards,
    loading: loading || progress.loading,
    error: error || progress.error,
  }
}
