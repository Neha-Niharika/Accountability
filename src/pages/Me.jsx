// Your own corner: review, vision board, period tracker, profile and sign out.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useProfile } from '../hooks/useProfile'
import { signOut } from '../services/authService'
import { getFirestoreErrorMessage } from '../services/goalService'

const SEX_LABELS = { female: 'Female', male: 'Male', unsaid: 'Prefer not to say' }

function Me() {
  const { user } = useAuth()
  const { sex, choose } = useProfile()
  const [error, setError] = useState('')

  async function handle(action, fallback) {
    setError('')
    try {
      await action()
    } catch (problem) {
      setError(fallback || getFirestoreErrorMessage(problem))
    }
  }

  const link = (to, title, text) => (
    <Link to={to} className="card list-row">
      <strong>{title}</strong>
      <span className="muted">{text}</span>
    </Link>
  )

  return (
    <div className="narrow">
      <div className="page-header">
        <h1>{user.displayName || 'Me'}</h1>
      </div>
      <p className="muted">{user.email}</p>
      {error && <p className="status status-error">{error}</p>}

      {link('/review', 'Sunday review', 'What you did, missed and earned')}
      {link('/vision', 'Vision board', 'Pictures of where you are going')}
      {sex === 'female' && link('/periods', 'Period tracker', 'History and next estimate')}
      {link('/guide', 'How it works', 'The tutorial again')}

      <div className="card form-field">
        <label htmlFor="sex">Sex (only you see it; it shows the period tracker)</label>
        <select id="sex" value={sex ?? ''} onChange={(event) => handle(() => choose(event.target.value))}>
          <option value="" disabled>
            Not answered
          </option>
          {Object.entries(SEX_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      <button type="button" className="btn btn-secondary btn-block" onClick={() => handle(signOut, 'Could not sign out. Please try again.')}>
        Sign out
      </button>
    </div>
  )
}

export default Me
