// Floating bottom navigation (a side bar on desktop). Every item has a text
// label under its icon. New goals are created from Home and Goals; sign out is
// on the Me page, so one stray tap can't sign you out.
import { Link, useLocation } from 'react-router-dom'
import { CalendarIcon, ClockIcon, HomeIcon, ListIcon, UserIcon, UsersIcon } from './Icons'

const ME_PAGES = ['/me', '/review', '/vision', '/periods', '/guide']
const ITEMS = [
  ['/', 'Home', HomeIcon, (path) => path === '/'],
  ['/planner', 'Planner', CalendarIcon, (path) => path === '/planner'],
  ['/timer', 'Timer', ClockIcon, (path) => path === '/timer'],
  ['/goals', 'Goals', ListIcon, (path) => path.startsWith('/goals') || path.startsWith('/plans')],
  ['/groups', 'Groups', UsersIcon, (path) => path.startsWith('/groups')],
  ['/me', 'Me', UserIcon, (path) => ME_PAGES.includes(path)],
]

function Navbar() {
  const { pathname } = useLocation()

  return (
    <nav className="bottom-nav" aria-label="Main">
      {ITEMS.map(([to, label, Icon, isActive]) => (
        <Link key={to} to={to} className={`nav-item${isActive(pathname) ? ' nav-item-active' : ''}`} aria-current={isActive(pathname) ? 'page' : undefined}>
          <Icon />
          <span>{label}</span>
        </Link>
      ))}
    </nav>
  )
}

export default Navbar
