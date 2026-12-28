import { Link } from 'react-router-dom'
import { frequencyLabel } from '../utils/constants'
import { formatDateKey } from '../utils/dates'
import { isInMinimum } from '../utils/minimum'
import { CategoryIcon } from './Icons'
import MinimumTag from './MinimumTag'
import StatusBadge from './StatusBadge'

// A summary of one goal. The title links to its details page.
// `purpose` is the big goal it is a step of.
function GoalCard({ goal, purpose }) {
  return (
    <li className="feed-item goal-card">
      <span className="icon-box" aria-hidden="true">
        <CategoryIcon category={goal.category} />
      </span>

      <div className="feed-item-text">
        <div className="goal-card-header">
          <Link to={`/goals/${goal.id}`} className="feed-item-title">
            {goal.title}
          </Link>
          <StatusBadge status={goal.status} />
        </div>
        <span className="feed-item-meta">
          {goal.category} · {frequencyLabel(goal)}
        </span>
        {isInMinimum(goal) && <MinimumTag />}
        {purpose && (
          <Link to={`/plans/${purpose.id}`} className="goal-tag">
            for {purpose.title}
          </Link>
        )}
        {goal.description && <p className="goal-card-description">{goal.description}</p>}
        <span className="feed-item-meta">
          From {formatDateKey(goal.startDate)}
          {goal.endDate && ` to ${formatDateKey(goal.endDate)}`}
        </span>
      </div>
    </li>
  )
}

export default GoalCard
