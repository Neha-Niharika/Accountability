// One plan: this month's milestone, this week's and today's steps, and the rewards
// on the way.
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import BackLink from '../components/BackLink'
import GoalRewards from '../components/GoalRewards'
import LoadError from '../components/LoadError'
import VisionArt from '../components/VisionArt'
import { useAuth } from '../hooks/useAuth'
import { useLoad } from '../hooks/useLoad'
import { useProgressRange } from '../hooks/useProgressRange'
import { useToday } from '../hooks/useToday'
import { deleteGoal, getFirestoreErrorMessage, getGoals, setGoalTick } from '../services/goalService'
import { getPlans, getVision, removeItem, savePlan, savePlanDone } from '../services/personalService'
import { parseDateKey, startOfWeek, toDateKey } from '../utils/dates'
import { planProgress } from '../utils/goalRewards'
import { joinBigGoals, stepsOf } from '../utils/planning'
import { isDoneForPeriod, isGoalDueOn, weekCount } from '../utils/progress'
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
  const steps = data.plan ? stepsOf(data.plan, data.goals) : []
  // Progress towards the end date counts from the day the plan was made.
  const startKey = data.plan?.createdAt?.toDate ? toDateKey(data.plan.createdAt.toDate()) : todayKey
  // From a Monday, because weekly steps are judged by whole weeks.
  const fromKey = toDateKey(startOfWeek(parseDateKey(startKey)))
  const repeating = steps.filter((goal) => goal.frequency !== 'once')
  const progress = useProgressRange(user.uid, repeating.map((goal) => goal.id), fromKey, todayKey)
  const [actionError, setActionError] = useState('')

  if (loading || progress.loading) return <p className="page-loading">Loading your plan…</p>
  if (error || progress.error) return <LoadError message={error || progress.error} />
  const { plan } = data
  if (!plan) return <LoadError message="This plan no longer exists." />

  const doneThisWeek = plan.done[weekKey] ?? []
  const current = steps.filter((goal) => goal.status === 'active' && isGoalInRange(goal, todayKey, todayKey))
  const daily = current.filter((goal) => goal.frequency === 'daily')
  const weekly = current.filter((goal) => goal.frequency === 'weekly')
  // Ticking one finishes it, so finished ones belong here too.
  const once = steps.filter((goal) => goal.frequency === 'once')
  const datesOf = (goal) => progress.doneDatesByGoal.get(goal.id) ?? new Set()
  const isMet = (goal) => isDoneForPeriod(goal, datesOf(goal), todayKey, weekKey)
  const countDone = (list) => `(${list.filter(isMet).length} of ${list.length})`

  // The box changes at once. A failed save puts it back.
  async function toggleGoal(goal, done) {
    // Unticking takes back the last tick: today's, or for a weekly step maybe an
    // earlier day of this week.
    const date = done ? todayKey : [...datesOf(goal)].sort().at(-1)
    const set = (ticked) => {
      if (goal.frequency === 'once') {
        const status = ticked ? 'completed' : 'active'
        const change = (other) => (other.id === goal.id ? { ...other, status } : other)
        return setData((previous) => ({ ...previous, goals: previous.goals.map(change) }))
      }
      progress.updateDoneDates(goal.id, (dates) => {
        const next = new Set(dates)
        if (ticked) next.add(date)
        else next.delete(date)
        return next
      })
    }
    setActionError('')
    set(done)
    try {
      await setGoalTick(user.uid, goal, date, done)
    } catch (firestoreError) {
      set(!done)
      setActionError(getFirestoreErrorMessage(firestoreError))
    }
  }

  // The same for the weekly steps of an older plan. A second tick builds on the
  // first even while the first is still being saved.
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
    await savePlan(user.uid, plan.id, change)
    setData((previous) => ({ ...previous, plan: { ...previous.plan, ...change } }))
  }

  async function handleDelete() {
    if (!window.confirm(`Delete the plan "${plan.title}" and its picture?`)) return
    // Its steps are goals with a history of their own, so that is a second question.
    const withSteps =
      steps.length > 0 &&
      window.confirm(`Also delete its steps (${steps.length}) and their history? Cancel keeps them in your list of goals.`)
    try {
      // The plan goes last: if something fails, it is still there to try again.
      if (withSteps) for (const goal of steps) await deleteGoal(user.uid, goal.id)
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
        This week ({doneThisWeek.length + weekly.filter(isMet).length} of {plan.weekly.length + weekly.length})
      </h2>
      {plan.weekly.length + weekly.length === 0 ? (
        <p className="muted">No weekly step.</p>
      ) : (
      <div className="card">
        {plan.weekly.map((step, index) => (
          <label key={index} className="check-field">
            <input type="checkbox" checked={doneThisWeek.includes(index)} onChange={() => toggle(index)} />
            <span>{step}</span>
          </label>
        ))}
        {weekly.map((goal) => {
          const done = datesOf(goal).has(todayKey) || isMet(goal)
          return (
            <label key={goal.id} className="check-field">
              <input type="checkbox" checked={done} onChange={() => toggleGoal(goal, !done)} />
              <span>
                {goal.title}
                {goal.timesPerWeek > 1 && ` · ${weekCount(datesOf(goal), weekKey, todayKey)} of ${goal.timesPerWeek}`}
              </span>
            </label>
          )
        })}
      </div>
      )}

      <h2 className="section-title">Today {daily.length > 0 && countDone(daily)}</h2>
      {daily.length === 0 && <p className="muted">No daily step.</p>}
      {daily.map((goal) => {
        const done = datesOf(goal).has(todayKey)
        return (
          <label key={goal.id} className="card check-field">
            <input type="checkbox" checked={done} onChange={() => toggleGoal(goal, !done)} />
            <span>{goal.title}</span>
          </label>
        )
      })}

      {once.length > 0 && (
        <>
          <h2 className="section-title">Just once {countDone(once)}</h2>
          <div className="card">
            {once.map((goal) => {
              const done = isMet(goal)
              // Its dates can be changed on its own page.
              const closed = !done && !isGoalDueOn(goal, todayKey)
              return (
                <label key={goal.id} className="check-field">
                  <input type="checkbox" checked={done} disabled={closed} onChange={() => toggleGoal(goal, !done)} />
                  <span>
                    {goal.title}
                    {closed && <span className="muted"> · not due today</span>}
                  </span>
                </label>
              )
            })}
          </div>
        </>
      )}

      <Link to={`/plans/${plan.id}/edit`} className="btn btn-secondary btn-block edit-steps">
        Edit steps
      </Link>
      </div>

      <div className="column plan-rewards">
      <GoalRewards
        key={plan.id}
        plan={plan}
        progress={planProgress(plan, steps, progress.doneDatesByGoal, startKey)}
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
