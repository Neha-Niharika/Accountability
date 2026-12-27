// Big goals in the List view of Goals: picture, this month and progress.
import { Link } from 'react-router-dom'
import VisionArt from './VisionArt'

function PlanList({ bigGoals }) {
  return (
    <section className="plan-list">
      <h2 className="section-title">Big goals</h2>
      {bigGoals.map(({ plan, theme, done, total }) => (
        <Link key={plan.id} to={`/plans/${plan.id}`} className="card plan-row">
          <span className="plan-thumb">
            <VisionArt theme={theme} />
          </span>
          <span className="plan-row-text">
            <strong>{plan.title}</strong>
            <span className="muted">{plan.month}</span>
            <progress className="counter-progress" value={done} max={total || 1} aria-label={`${done} of ${total} steps done`} />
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
