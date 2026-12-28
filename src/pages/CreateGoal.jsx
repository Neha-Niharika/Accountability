import { useNavigate } from 'react-router-dom'
import GoalForm from '../components/GoalForm'
import { useAuth } from '../hooks/useAuth'
import { useGoals } from '../hooks/useGoals'
import { useTutorial } from '../hooks/useTutorial'
import { createGoal } from '../services/goalService'
import { isInMinimum } from '../utils/minimum'

function CreateGoal() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const tutorial = useTutorial()
  const { goals } = useGoals(user.uid)
  const minimumCount = goals.filter((goal) => goal.status === 'active' && isInMinimum(goal)).length

  // GoalForm validates first and shows any error this throws.
  async function handleCreate(values) {
    const goalId = await createGoal(user.uid, values)
    if (!tutorial.goOn('Goal created.')) navigate(`/goals/${goalId}`, { state: { message: 'Goal created.' } })
  }

  return (
    <>
      <div className="page-header">
        <h1>New goal</h1>
      </div>
      <GoalForm
        minimumCount={minimumCount}
        submitLabel="Create goal"
        submittingLabel="Creating…"
        cancelTo="/goals"
        onSubmit={handleCreate}
      />
    </>
  )
}

export default CreateGoal
