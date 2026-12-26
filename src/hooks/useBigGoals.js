// Your big goals (plans) joined with their pictures and today's progress, plus
// the pictures that have no plan yet.
import { getPlans, getVision } from '../services/personalService'
import { joinBigGoals } from '../utils/planning'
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
  // A plan may still list a daily goal that has since been deleted.
  const dailyIds = data.plans.flatMap((plan) => plan.goalIds).filter((id) => goals.some((goal) => goal.id === id))
  const progress = useProgressRange(uid, dailyIds, todayKey, todayKey)
  const doneToday = new Set(dailyIds.filter((id) => progress.doneDatesByGoal.get(id)?.has(todayKey)))

  const setCards = (update) => setData((previous) => ({ ...previous, cards: update(previous.cards) }))

  return {
    ...joinBigGoals(data.plans, data.cards, dailyIds, doneToday, weekKey),
    setCards,
    loading: loading || progress.loading,
    error: error || progress.error,
  }
}
