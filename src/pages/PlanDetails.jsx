// One plan: this month's milestone, this week's steps and today's daily goals.
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import LoadError from '../components/LoadError'
import { useAuth } from '../hooks/useAuth'
import { useLoad } from '../hooks/useLoad'
import { useToday } from '../hooks/useToday'
import { getFirestoreErrorMessage, getGoals } from '../services/goalService'
import { getPlans, removeItem, savePlanDone } from '../services/personalService'
import { startOfWeek, toDateKey } from '../utils/dates'

function PlanDetails() {
  const { planId } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const weekKey = toDateKey(startOfWeek(useToday()))
  const { data, setData, loading, error } = useLoad(
    `plan|${user.uid}|${planId}`,
    async () => {
      const [plans, goals] = await Promise.all([getPlans(user.uid), getGoals(user.uid)])
      return { plan: plans.find((plan) => plan.id === planId) ?? null, goals }
    },
    { plan: null, goals: [] },
  )
  const [actionError, setActionError] = useState('')

  if (loading) return <p className="page-loading">Loading your plan…</p>
  if (error) return <LoadError message={error} />
  const { plan, goals } = data
  if (!plan) return <LoadError message="This plan no longer exists." />

  const doneThisWeek = plan.done[weekKey] ?? []
  const daily = goals.filter((goal) => plan.goalIds.includes(goal.id))

  async function toggle(index) {
    const next = doneThisWeek.includes(index) ? doneThisWeek.filter((i) => i !== index) : [...doneThisWeek, index]
    const done = { ...plan.done, [weekKey]: next }
    setActionError('')
    try {
      await savePlanDone(user.uid, plan.id, done)
      setData((previous) => ({ ...previous, plan: { ...previous.plan, done } }))
    } catch (firestoreError) {
      setActionError(getFirestoreErrorMessage(firestoreError))
    }
  }

  async function handleDelete() {
    if (!window.confirm(`Delete the plan "${plan.title}"? Its daily goals are kept.`)) return
    try {
      await removeItem(user.uid, 'plans', plan.id)
      navigate('/goals')
    } catch (firestoreError) {
      setActionError(getFirestoreErrorMessage(firestoreError))
    }
  }

  return (
    <div className="narrow">
      <Link to="/goals" className="back-link">
        All goals
      </Link>
      <div className="page-header">
        <h1>{plan.title}</h1>
      </div>
      {actionError && <p className="status status-error">{actionError}</p>}

      <h2 className="section-title">This month</h2>
      <p className="card">{plan.month}</p>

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
      {daily.map((goal) => (
        <Link key={goal.id} to={`/goals/${goal.id}`} className="card list-row">
          <strong>{goal.title}</strong>
          <span className="muted">Tick it on Home</span>
        </Link>
      ))}

      <button type="button" className="btn btn-danger btn-block" onClick={handleDelete}>
        Delete plan
      </button>
    </div>
  )
}

export default PlanDetails
