// Sends you to the tutorial the first time you reach Home, and again only when
// it has new steps. Other addresses, such as a shared link, are left alone.
import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { getSeenTutorial } from '../services/tutorialService'
import { LATEST_VERSION } from '../utils/tutorial'

function TutorialGate() {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    if (pathname !== '/') return
    let ignore = false
    console.log('TGATE run')
    getSeenTutorial(user.uid, LATEST_VERSION).then((seen) => {
      console.log('TGATE seen', seen, 'ignore', ignore)
      if (!ignore && seen < LATEST_VERSION) navigate('/guide', { state: { seen } })
    })
    return () => {
      ignore = true
    }
  }, [user.uid, pathname, navigate])

  return null
}

export default TutorialGate
