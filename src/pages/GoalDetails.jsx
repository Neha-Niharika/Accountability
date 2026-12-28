import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import EmptyState from '../components/EmptyState'
import GoalProgress from '../components/GoalProgress'
import { CategoryIcon, ChevronLeftIcon } from '../components/Icons'
import LoadError from '../components/LoadError'
import StatusBadge from '../components/StatusBadge'
import { useAuth } from '../hooks/useAuth'
import { useFlashMessage } from '../hooks/useFlashMessage'
import { useGoal } from '../hooks/useGoal'
import { deleteGoal, getFirestoreErrorMessage, setGoalStatus } from '../services/goalService'
import { frequencyLabel } from '../utils/constants'
import { formatDateKey } from '../utils/dates'
import { isInMinimum } from '../utils/minimum'

const timestampFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
})

function GoalDetails() {
  const { goalId } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const { goal, setGoal, loading, error } = useGoal(user.uid, goalId)
  const [message, setMessage] = useFlashMessage()
  const [actionError, setActionError] = useState('')
  const [busy, setBusy] = useState(false)
  const [restarts, setRestarts] = useState(0)

  async function handleToggleStatus() {
    const nextStatus = goal.status === 'active' ? 'completed' : 'active'
    setMessage('')
    setActionError('')
    setBusy(true)
    try {
      await setGoalStatus(user.uid, goal, nextStatus)
      // Update our copy so the page reflects the change without reloading.
      setGoal({ ...goal, status: nextStatus, updatedAt: new Date() })
      if (nextStatus === 'active') setRestarts((count) => count + 1)
      setMessage(nextStatus === 'completed' ? 'Goal finished. Well done!' : 'Goal is active again.')
    } catch (firestoreError) {
      setActionError(getFirestoreErrorMessage(firestoreError))
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete() {
    if (!window.confirm(`Delete "${goal.title}" and all its progress? This cannot be undone.`)) return

    setMessage('')
    setActionError('')
    setBusy(true)
    try {
      await deleteGoal(user.uid, goal.id)
      navigate('/goals?view=list', { replace: true, state: { message: 'Goal deleted.' } })
    } catch (firestoreError) {
      setActionError(getFirestoreErrorMessage(firestoreError))
      setBusy(false)
    }
  }

  if (loading) return <p className="page-loading">Loading goal…</p>
  if (error) return <LoadError message={error} />
  if (!goal) {
    return (
      <EmptyState
        title="Goal not found"
        message="It may have been deleted."
        action={
          <Link to="/goals?view=list" className="btn btn-primary">
            Back to my goals
          </Link>
        }
      />
    )
  }

  // Under the goal's details. On a phone they come after its progress instead, so
  // you meet "Mark done" before "Delete".
  const actions = (
    <>
      <button type="button" className="btn btn-danger" onClick={handleDelete} disabled={busy}>
        Delete
      </button>
      <Link to={`/goals/${goal.id}/edit`} className="btn btn-secondary">
        Edit
      </Link>
      <button type="button" className="btn btn-secondary" onClick={handleToggleStatus} disabled={busy}>
        {goal.status === 'active' ? 'Finish this goal' : 'Start it again'}
      </button>
    </>
  )

  return (
    <>
      <p>
        <Link to="/goals?view=list" className="back-link">
          <ChevronLeftIcon />
          My goals
        </Link>
      </p>

      {message && <p className="status status-success page-status">{message}</p>}
      {actionError && <p className="status status-error page-status">{actionError}</p>}

      {/* Phones: stacked. Desktop: goal info on the left, progress on the right. */}
      <div className="details-grid">
        <div className="hero-card">
          <span className="hero-blob" aria-hidden="true" />
          <div className="hero-heading">
            <span className="hero-icon" aria-hidden="true">
              <CategoryIcon category={goal.category} size={30} />
            </span>
            <div className="goal-card-header">
              <h1>{goal.title}</h1>
              <StatusBadge status={goal.status} />
            </div>
          </div>
          {goal.description && <p className="goal-description">{goal.description}</p>}

          <dl className="details-list">
            <dt>Category</dt>
            <dd>{goal.category}</dd>
            <dt>Frequency</dt>
            <dd>{frequencyLabel(goal)}</dd>
            <dt>Daily minimum</dt>
            <dd>{isInMinimum(goal) ? 'Yes' : 'No'}</dd>
            <dt>Start date</dt>
            <dd>{formatDateKey(goal.startDate)}</dd>
            <dt>End date</dt>
            <dd>{goal.endDate ? formatDateKey(goal.endDate) : 'No end date'}</dd>
            <dt>Created</dt>
            <dd>{goal.createdAt ? timestampFormatter.format(goal.createdAt) : '—'}</dd>
            <dt>Last updated</dt>
            <dd>{goal.updatedAt ? timestampFormatter.format(goal.updatedAt) : '—'}</dd>
          </dl>

          <div className="form-actions not-on-phones">{actions}</div>
        </div>

        {/* Starting a one-time goal again removes its tick, so a new key loads the history again. */}
        <GoalProgress key={restarts} goal={goal} onStatus={(status) => setGoal({ ...goal, status, updatedAt: new Date() })} />
        <div className="form-actions only-on-phones">{actions}</div>
      </div>
    </>
  )
}

export default GoalDetails
