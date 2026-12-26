// Keeps the focus timer in sight on the other pages, and in the browser tab.
import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useTimer } from '../hooks/useTimer'
import { formatClock, MODES } from '../utils/timer'
import { ClockIcon } from './Icons'

function TimerChip() {
  const { running, started, left, mode } = useTimer()
  const { pathname } = useLocation()
  const clock = formatClock(left)

  useEffect(() => {
    if (!running) return
    const title = document.title
    return () => {
      document.title = title
    }
  }, [running])

  useEffect(() => {
    if (running) document.title = `${clock} · ${MODES[mode]}`
  }, [running, clock, mode])

  // Paused part-way counts too, so a half-done session isn't forgotten.
  if ((!running && !started) || pathname === '/timer') return null

  return (
    <Link to="/timer" className="timer-chip">
      <ClockIcon size={18} />
      <strong>{clock}</strong>
      <span>{running ? MODES[mode] : 'Paused'}</span>
    </Link>
  )
}

export default TimerChip
