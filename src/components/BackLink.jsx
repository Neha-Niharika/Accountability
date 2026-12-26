// "Back" at the top of a page you reach from another one. Pages in the bottom
// bar don't need it.
import { Link } from 'react-router-dom'
import { ChevronLeftIcon } from './Icons'

function BackLink({ to, label }) {
  return (
    <p>
      <Link to={to} className="back-link">
        <ChevronLeftIcon />
        {label}
      </Link>
    </p>
  )
}

export default BackLink
