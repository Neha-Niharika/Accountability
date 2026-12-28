// The tutorial while you try one of its steps on another page. AppLayout keeps it:
// { seen, index, total }, or null when you are not in the tutorial.
// Usage: if (!tutorial.goOn('Goal created.')) navigate(`/goals/${goalId}`)
import { useNavigate, useOutletContext } from 'react-router-dom'

export function useTutorial() {
  const { tutorial, setTutorial } = useOutletContext()
  const navigate = useNavigate()

  // Back to the tutorial, one step further. Returns false if you didn't come from it.
  function goOn(message) {
    if (!tutorial) return false
    navigate('/guide', { state: { seen: tutorial.seen, index: tutorial.index + 1, message } })
    return true
  }

  return { tutorial, setTutorial, goOn }
}
