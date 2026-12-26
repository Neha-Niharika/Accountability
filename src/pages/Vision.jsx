// Your private vision board. Tap a card to see its line; tap again for the picture.
import { useState } from 'react'
import LoadError from '../components/LoadError'
import VisionArt from '../components/VisionArt'
import { useAuth } from '../hooks/useAuth'
import { useLoad } from '../hooks/useLoad'
import { getFirestoreErrorMessage } from '../services/goalService'
import { addVisionCard, getVision, removeItem } from '../services/personalService'
import { suggestTheme, VISION_THEMES } from '../utils/planning'
import BackLink from '../components/BackLink'

function Vision() {
  const { user } = useAuth()
  const { data: cards, setData, loading, error } = useLoad(`vision|${user.uid}`, () => getVision(user.uid), [])
  const [title, setTitle] = useState('')
  const [theme, setTheme] = useState(null) // chosen with "Try another"
  const [flipped, setFlipped] = useState(null)
  const [actionError, setActionError] = useState('')
  const shown = theme ?? suggestTheme(title)

  async function run(action) {
    setActionError('')
    try {
      await action()
    } catch (firestoreError) {
      setActionError(getFirestoreErrorMessage(firestoreError))
    }
  }

  function handleAdd(event) {
    event.preventDefault()
    if (!title.trim()) return
    run(async () => {
      const card = await addVisionCard(user.uid, title, shown)
      setData((previous) => [...previous, card])
      setTitle('')
      setTheme(null)
    })
  }

  function handleRemove(card) {
    if (!window.confirm(`Remove "${card.title}" from your board?`)) return
    run(async () => {
      await removeItem(user.uid, 'vision', card.id)
      setData((previous) => previous.filter((other) => other.id !== card.id))
    })
  }

  if (loading) return <p className="page-loading">Loading your board…</p>
  if (error) return <LoadError message={error} />

  return (
    <div className="narrow">
      <BackLink to="/me" label="Me" />
      <div className="page-header">
        <h1>Vision board</h1>
      </div>
      {actionError && <p className="status status-error">{actionError}</p>}
      {cards.length === 0 && <p className="muted">Add a picture of where you are going.</p>}
      <ul className="vision-grid">
        {cards.map((card) => (
          <li key={card.id}>
            <button type="button" className="vision-card" onClick={() => setFlipped(flipped === card.id ? null : card.id)} aria-pressed={flipped === card.id}>
              <VisionArt theme={card.theme} />
              <span>{flipped === card.id ? VISION_THEMES[card.theme]?.line : card.title}</span>
            </button>
            <button type="button" className="reward-remove" onClick={() => handleRemove(card)}>
              Remove
            </button>
          </li>
        ))}
      </ul>

      <form className="card" onSubmit={handleAdd}>
        <div className="form-field">
          <label htmlFor="vision-title">Add a card</label>
          <input id="vision-title" value={title} maxLength={60} placeholder="My own flat, run 5 km" onChange={(event) => { setTitle(event.target.value); setTheme(null) }} />
        </div>
        {title.trim() && (
          <>
            <div className="vision-card vision-preview">
              <VisionArt theme={shown} />
              <span>{title}</span>
            </div>
            <button type="button" className="btn btn-secondary btn-block" onClick={() => setTheme((shown + 1) % VISION_THEMES.length)}>
              Try another picture
            </button>
          </>
        )}
        <button type="submit" className="btn btn-primary btn-block" disabled={!title.trim()}>
          Add to my board
        </button>
      </form>
    </div>
  )
}

export default Vision
