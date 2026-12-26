// Floating bottom navigation: Home, Timer, Goals, a raised "+" button for a new goal,
// Groups, and Account. Every item has a text label under its icon.
// Sign out lives in the Account menu, so one stray tap can't sign you out.
import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { signOut } from '../services/authService'
import { ClockIcon, HomeIcon, ListIcon, LogOutIcon, PlusIcon, UserIcon, UsersIcon } from './Icons'

function Navbar() {
  const location = useLocation()
  const { user } = useAuth()
  const [error, setError] = useState('')

  // Work out which item is active. /goals/new belongs to the "+" button.
  const goalsActive = location.pathname.startsWith('/goals') && location.pathname !== '/goals/new'
  const groupsActive = location.pathname.startsWith('/groups')

  async function handleSignOut() {
    setError('')
    try {
      await signOut()
      // onAuthStateChanged sets user to null, and ProtectedRoute redirects.
    } catch {
      setError('Could not sign out. Please try again.')
    }
  }

  function itemProps(active) {
    return {
      className: `nav-item${active ? ' nav-item-active' : ''}`,
      'aria-current': active ? 'page' : undefined,
    }
  }

  return (
    <>
      {error && (
        <p className="status status-error nav-toast" role="alert">
          {error}
        </p>
      )}
      <nav className="bottom-nav" aria-label="Main">
        <Link to="/" {...itemProps(location.pathname === '/')}>
          <HomeIcon />
          <span>Home</span>
        </Link>
        <Link to="/timer" {...itemProps(location.pathname === '/timer')}>
          <ClockIcon />
          <span>Timer</span>
        </Link>
        <Link to="/goals" {...itemProps(goalsActive)}>
          <ListIcon />
          <span>Goals</span>
        </Link>
        <Link to="/goals/new" className="nav-new" aria-label="New goal">
          <span className="nav-fab">
            <PlusIcon />
          </span>
          <span>New</span>
        </Link>
        <Link to="/groups" {...itemProps(groupsActive)}>
          <UsersIcon />
          <span>Groups</span>
        </Link>
        {/* The browser's popover closes on Escape or a tap outside. */}
        <button type="button" className="nav-item" popoverTarget="account-menu">
          <UserIcon />
          <span>Account</span>
        </button>
      </nav>
      <div id="account-menu" className="account-menu" popover="auto">
        <p className="account-name">{user.displayName || 'Signed in'}</p>
        <p className="account-email muted">{user.email}</p>
        {/* Close the menu on the way, as a popover stays open across pages. */}
        <Link to="/guide" className="btn btn-secondary btn-block" onClick={(event) => event.currentTarget.parentElement.hidePopover()}>
          How it works
        </Link>
        <button type="button" className="btn btn-secondary btn-block" onClick={handleSignOut}>
          <LogOutIcon size={18} />
          Sign out
        </button>
      </div>
    </>
  )
}

export default Navbar
