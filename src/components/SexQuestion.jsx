// Asked once, on Home, until it is answered.
import { useState } from 'react'
import { useProfile } from '../hooks/useProfile'
import { getFirestoreErrorMessage } from '../services/goalService'

function SexQuestion() {
  const { sex, choose } = useProfile()
  const [error, setError] = useState('')
  if (sex !== null) return null

  async function answer(value) {
    setError('')
    try {
      await choose(value)
    } catch (firestoreError) {
      setError(getFirestoreErrorMessage(firestoreError))
    }
  }

  return (
    <section className="card sex-question" aria-labelledby="sex-question-title">
      <h2 id="sex-question-title">Are you male or female?</h2>
      <p className="muted">Used only to show the period tracker. Only you can see it.</p>
      {error && <p className="status status-error">{error}</p>}
      <div className="form-actions">
        <button type="button" className="btn btn-secondary" onClick={() => answer('female')}>Female</button>
        <button type="button" className="btn btn-secondary" onClick={() => answer('male')}>Male</button>
        <button type="button" className="reward-remove" onClick={() => answer('unsaid')}>Prefer not to say</button>
      </div>
    </section>
  )
}

export default SexQuestion
