// While you try a step of the tutorial: the way back to the step after it.
import { Link, useLocation } from 'react-router-dom'
import { CloseIcon } from './Icons'

function TutorialChip({ tutorial, onClose }) {
  const { pathname } = useLocation()
  if (!tutorial || pathname === '/guide') return null

  const { seen, index, total } = tutorial
  return (
    <div className="timer-chip tutorial-chip">
      <Link to="/guide" state={{ seen, index: index + 1 }}>
        <span>
          Tutorial: step {index + 2} of {total}
        </span>
        <strong>Continue</strong>
      </Link>
      <button type="button" className="close-button" onClick={onClose} aria-label="Close the tutorial">
        <CloseIcon size={18} />
      </button>
    </div>
  )
}

export default TutorialChip
