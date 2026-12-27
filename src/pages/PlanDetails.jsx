// One plan: this month's milestone, this week's steps, today's daily goals and
// the rewards on the way.
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import BackLink from '../components/BackLink'
import GoalRewards from '../components/GoalRewards'
import LoadError from '../components/LoadError'
import VisionArt from '../components/VisionArt'
import { useAuth } from '../hooks/useAuth'
import { useLoad } from '../hooks/useLoad'
import { useProgressRange } from '../hooks/useProgressRange'
import { useToday } from '../hooks/useToday'
import { getFirestoreErrorMessage, getGoals } from '../services/goalService'
import { getPlans, getVision, removeItem, savePlanDone, savePlanRewards } from '../services/personalService'
import { markGoalDone, undoGoalDone } from '../services/progressService'
import { startOfWeek, toDateKey } from '../utils/dates'
import { planProgress } from '../utils/goalRewards'
import { joinBigGoals } from '../utils/planning'
import { isGoalInRange } from '../utils/stats'

function PlanDetails() {
  const { planId } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const today = useToday()
  const todayKey = toDateKey(today)
  const weekKey = toDateKey(startOfWeek(today))
  const { data, setData, loading, error } = useLoad(
    `plan|${user.uid}|${planId}`,
    async () => {
      const [plans, goals, cards] = await Promise.all([getPlans(user.uid), getGoals(user.uid), getVision(user.uid)])
      const picture = joinBigGoals(plans, cards, [], new Set(), weekKey).bigGoals.find((big) => big.plan.id === planId)
      return { plan: picture?.plan ?? null, goals, theme: picture?.theme, cardId: picture?.cardId }
    },
    { plan: null, goals: [] },
  )
  const dailyIds = (data.plan?.goalIds ?? []).filter((id) => data.goals.some((goal) => goal.id === id))
  // Progress towards the end date counts from the day the plan was made.
  const startKey = data.plan?.createdAt?.toDate ? toDateKey(data.plan.createdAt.toDate()) : todayKey
  const progress = useProgressRange(user.uid, dailyIds, startKey, todayKey)
  const [actionError, setActionError] = useState('')

  if (loading || progress.loading) return <p className="page-loading">Loading your plan…</p>
  if (error || progress.error) return <LoadError message={error || progress.error} />
  const { plan, goals } = data
  if (!plan) return <LoadError message="This plan no longer exists." />

  const doneThisWeek = plan.done[weekKey] ?? []
  const daily = goals.filter(
    (goal) => plan.goalIds.includes(goal.id) && goal.status === 'active' && isGoalInRange(goal, todayKey, todayKey),
  )

  async function toggleDaily(goalId, done) {
    setActionError('')
    try {
      await (done ? markGoalDone : undoGoalDone)(user.uid, goalId, todayKey)
      progress.updateDoneDates(goalId, (dates) => {
        const next = new Set(dates)
        if (done) next.add(todayKey)
        else next.delete(todayKey)
        return next
      })
    } catch (firestoreError) {
      setActionError(getFirestoreErrorMessage(firestoreError))
    }
  }

  // The box changes at once, so a second tick builds on the first even while
  // the first is still being saved. A failed save puts that one box back.
  async function toggle(index) {
    const on = !doneThisWeek.includes(index)
    const withStep = (done, ticked) => {
      const others = (done[weekKey] ?? []).filter((i) => i !== index)
      return { ...done, [weekKey]: ticked ? [...others, index] : others }
    }
    const set = (ticked) =>
      setData((previous) => ({ ...previous, plan: { ...previous.plan, done: withStep(previous.plan.done, ticked) } }))
    setActionError('')
    set(on)
    try {
      await savePlanDone(user.uid, plan.id, withStep(plan.done, on))
    } catch (firestoreError) {
      set(!on)
      setActionError(getFirestoreErrorMessage(firestoreError))
    }
  }

  // Errors are shown by the rewards card.
  async function changeRewards(change) {
    await savePlanRewards(user.uid, plan.id, change)
    setData((previous) => ({ ...previous, plan: { ...previous.plan, ...change } }))
  }

  async function handleDelete() {
    if (!window.confirm(`Delete the plan "${plan.title}" and its picture? Its daily goals are kept.`)) return
    try {
      if (data.cardId) await removeItem(user.uid, 'vision', data.cardId)
      await removeItem(user.uid, 'plans', plan.id)
      navigate('/goals')
    } catch (firestoreError) {
      setActionError(getFirestoreErrorMessage(firestoreError))
    }
  }

  return (
    <div className="narrow plan-page">
      <BackLink to="/goals" label="All goals" />
      <div className="plan-hero">
        <VisionArt theme={data.theme} whole />
      </div>
      <div className="page-header">
        <h1>{plan.title}</h1>
      </div>
      {actionError && <p className="status status-error">{actionError}</p>}

      <div className="plan-month">
      <h2 className="section-title">This month</h2>
      <p className="card">{plan.month}</p>
      </div>

      <div className="column plan-steps">
      <h2 className="section-title">
        This week ({doneThisWeek.length} of {plan.weekly.length})
      </h2>
      <div className="card">
        {plan.weekly.map((step, index) => (
          <label key={index} className="check-field">
            <input type="checkbox" checked={doneThisWeek.includes(index)} onChange={() => toggle(index)} />
            <span>{step}</span>
          </label>
        ))}
      </div>

      <h2 className="section-title">Today</h2>
      {daily.length === 0 && <p className="muted">No daily step.</p>}
      {daily.map((goal) => {
        const done = Boolean(progress.doneDatesByGoal.get(goal.id)?.has(todayKey))
        return (
          <label key={goal.id} className="card check-field">
            <input type="checkbox" checked={done} onChange={() => toggleDaily(goal.id, !done)} />
            <span>{goal.title}</span>
          </label>
        )
      })}
      </div>

      <div className="column plan-rewards">
      <GoalRewards
        key={plan.id}
        plan={plan}
        progress={planProgress(plan, goals.filter((goal) => plan.goalIds.includes(goal.id)), progress.doneDatesByGoal, startKey)}
        startKey={startKey}
        todayKey={todayKey}
        onSave={changeRewards}
        onClaim={(claimed) => changeRewards({ claimed })}
      />

      <button type="button" className="btn btn-danger btn-block" onClick={handleDelete}>
        Delete plan
      </button>
      </div>
    </div>
  )
}

export default PlanDetails
