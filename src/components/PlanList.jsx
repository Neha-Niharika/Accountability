// Your plans, above the goal list: each breaks a big goal into this month,
// this week and today.
import { Link } from 'react-router-dom'
import { useLoad } from '../hooks/useLoad'
import { getPlans } from '../services/personalService'

function PlanList({ uid }) {
  const { data: plans, loading, error } = useLoad(`plans|${uid}`, () => getPlans(uid), [])

  return (
    <section className="plan-list">
      <h2 className="section-title">Plans</h2>
      {error && <p className="status status-error">{error}</p>}
      {!loading &&
        plans.map((plan) => (
          <Link key={plan.id} to={`/plans/${plan.id}`} className="card list-row">
            <strong>{plan.title}</strong>
            <span className="muted">{plan.month}</span>
          </Link>
        ))}
      <Link to="/plans/new" className="btn btn-secondary btn-block">
        New goal with a plan
      </Link>
    </section>
  )
}

export default PlanList
