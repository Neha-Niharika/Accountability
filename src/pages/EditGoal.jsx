import { Link, useNavigate, useParams } from 'react-router-dom'
import EmptyState from '../components/EmptyState'
import GoalForm from '../components/GoalForm'
import LoadError from '../components/LoadError'
import { useAuth } from '../hooks/useAuth'
import { useGoals } from '../hooks/useGoals'
import { useGoal } from '../hooks/useGoal'
import { updateGoal } from '../services/goalService'
import { toFormValues } from '../utils/goalForm'
import { isInMinimum } from '../utils/minimum'

function EditGoal() {
  const { goalId } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const { goal, loading, error } = useGoal(user.uid, goalId)
  const { goals } = useGoals(user.uid)
  const minimumCount = goals.filter(
    (other) => other.id !== goalId && other.status === 'active' && isInMinimum(other),
  ).length

  async function handleSave(values) {
    await updateGoal(user.uid, goalId, values)
    navigate(`/goals/${goalId}`, { state: { message: 'Changes saved.' } })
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

  return (
    <>
      <div className="page-header">
        <h1>Edit goal</h1>
      </div>
      <GoalForm
        minimumCount={minimumCount}
        initialValues={toFormValues(goal)}
        // The tick decides whether a one-time goal is finished.
        showStatus={goal.frequency !== 'once'}
        submitLabel="Save changes"
        submittingLabel="Saving…"
        cancelTo={`/goals/${goalId}`}
        onSubmit={handleSave}
      />
    </>
  )
}

export default EditGoal
