// Big goals in the List view of Goals: picture, this month and the steps done.
import { Link } from 'react-router-dom'
import { stepsDone } from '../utils/planning'
import VisionArt from './VisionArt'

function PlanList({ bigGoals }) {
  return (
    <section className="plan-list">
      <h2 className="section-title">Big goals</h2>
      {bigGoals.map(({ plan, theme, ...steps }) => (
        <Link key={plan.id} to={`/plans/${plan.id}`} className="card plan-row">
          <span className="plan-thumb">
            <VisionArt theme={theme} />
          </span>
          <span className="plan-row-text">
            <strong>{plan.title}</strong>
            <span className="muted">{plan.month}</span>
            <span className="plan-row-steps">{stepsDone(steps).join(' · ')}</span>
          </span>
        </Link>
      ))}
      <Link to="/plans/new" className="btn btn-secondary btn-block">
        New goal with a plan
      </Link>
    </section>
  )
}

export default PlanList
