// Shared frame for every signed-in page: the current page, then the floating nav.
import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { useOnlineStatus } from '../hooks/useOnlineStatus'
import { TimerProvider } from '../context/TimerProvider'
import CheckinReminder from './CheckinReminder'
import Navbar from './Navbar'
import TimerChip from './TimerChip'
import TutorialChip from './TutorialChip'
import TutorialGate from './TutorialGate'

function AppLayout() {
  const online = useOnlineStatus()
  const location = useLocation()
  const [tutorial, setTutorial] = useState(null) // see hooks/useTutorial.js

  return (
    <TimerProvider>
      {!online && (
        <p className="offline-banner" role="status">
          You’re offline. Changes can’t be saved until your connection is back.
        </p>
      )}
      <TutorialGate />
      {/* On a desktop these float in the empty middle of the header. */}
      <div className="top-notes">
        <CheckinReminder />
        <TutorialChip tutorial={tutorial} onClose={() => setTutorial(null)} />
        <TimerChip />
      </div>
      {/* A new key on each page change replays the CSS fade-in transition. */}
      <main className="container page-transition" key={location.pathname}>
        {/* React Router renders the matching child route here. */}
        <Outlet context={{ tutorial, setTutorial }} />
      </main>
      <Navbar />
    </TimerProvider>
  )
}

export default AppLayout
