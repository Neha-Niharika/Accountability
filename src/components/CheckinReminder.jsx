// From 7 pm, until today's check-in is saved: a reminder at the top of the app.
// It only shows while the app is open; nothing is sent to a closed phone.
import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { hasCheckin } from '../services/reviewService'
import { toDateKey } from '../utils/dates'

const REMIND_FROM_HOUR = 19

function CheckinReminder() {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const [now, setNow] = useState(() => new Date())
  const [missingFor, setMissingFor] = useState(null)
  const [dismissed, setDismissed] = useState(null)
  const todayKey = toDateKey(now)
  const due = now.getHours() >= REMIND_FROM_HOUR

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    if (!due) return
    let ignore = false
    // If it can't be read (offline), stay quiet.
    hasCheckin(user.uid, todayKey)
      .then((exists) => {
        if (!ignore) setMissingFor(exists ? null : todayKey)
      })
      .catch(() => {})
    return () => {
      ignore = true
    }
  }, [user.uid, todayKey, due, pathname])

  if (!due || missingFor !== todayKey || dismissed === todayKey || pathname === '/checkin') return null

  return (
    <aside className="reminder" role="status">
      <p>What did you achieve today, and what did you miss?</p>
      <Link to="/checkin" className="btn btn-primary btn-small">
        Check in
      </Link>
      <button type="button" className="btn btn-secondary btn-small" onClick={() => setDismissed(todayKey)}>
        Later
      </button>
    </aside>
  )
}

export default CheckinReminder
