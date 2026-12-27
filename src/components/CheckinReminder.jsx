// Asks about your day once, when you open the app after 7 pm and today's
// check-in isn't saved. The cross, "Later" or moving to another page closes it,
// and it stays closed until the app is opened again.
import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { hasCheckin } from '../services/reviewService'
import { toDateKey } from '../utils/dates'
import { CloseIcon } from './Icons'

const REMIND_FROM_HOUR = 19

function CheckinReminder() {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const [openedAt] = useState(pathname)
  const [show, setShow] = useState(false)

  useEffect(() => {
    const now = new Date()
    if (now.getHours() < REMIND_FROM_HOUR) return
    let ignore = false
    // If it can't be read (offline), stay quiet.
    hasCheckin(user.uid, toDateKey(now))
      .then((exists) => {
        if (!ignore) setShow(!exists)
      })
      .catch(() => {})
    return () => {
      ignore = true
    }
  }, [user.uid])

  if (show && (pathname !== openedAt || pathname === '/checkin')) setShow(false)
  if (!show) return null

  return (
    <aside className="reminder" role="status">
      <p>What did you achieve today, and what did you miss?</p>
      {/* Dark, not red: it lies over pages that have a main button of their own. */}
      <Link to="/checkin" className="btn btn-dark btn-small">
        Check in
      </Link>
      <button type="button" className="btn btn-secondary btn-small reminder-later" onClick={() => setShow(false)}>
        Later
      </button>
      <button type="button" className="close-button" onClick={() => setShow(false)} aria-label="Close">
        <CloseIcon />
      </button>
    </aside>
  )
}

export default CheckinReminder
