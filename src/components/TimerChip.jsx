// Keeps the focus timer in sight on the other pages, and in the browser tab.
// The cross only hides it: the timer itself carries on, and starting it again
// brings this back. After a session on a goal it leads to the question whether to
// tick it, and then the cross means "not yet".
import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useTimer } from '../hooks/useTimer'
import { formatClock, MODES } from '../utils/timer'
import { ClockIcon, CloseIcon } from './Icons'

function TimerChip() {
  const { running, started, left, mode, hidden, ask, answer, setOptions } = useTimer()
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

  if (ask && pathname !== '/timer') {
    return (
      <div className="timer-chip">
        <Link to="/timer">
          <ClockIcon size={18} />
          <span>Session done.</span>
          <strong>Tick your goal?</strong>
        </Link>
        <button type="button" className="close-button" onClick={() => answer(false)} aria-label="Not yet">
          <CloseIcon size={18} />
        </button>
      </div>
    )
  }

  // Paused part-way counts too, so a half-done session isn't forgotten.
  if (hidden || (!running && !started) || pathname === '/timer') return null

  return (
    <div className="timer-chip">
      <Link to="/timer">
        <ClockIcon size={18} />
        <strong>{clock}</strong>
        <span>{running ? MODES[mode] : 'Paused'}</span>
      </Link>
      <button type="button" className="close-button" onClick={() => setOptions({ hidden: true })} aria-label="Hide the timer">
        <CloseIcon size={18} />
      </button>
    </div>
  )
}

export default TimerChip
