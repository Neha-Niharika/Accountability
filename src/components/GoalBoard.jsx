// The Board view of Goals: each big goal as its picture, and pictures that have
// no plan yet. Tap a big goal to open its steps.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getFirestoreErrorMessage } from '../services/goalService'
import { addVisionCard, removeItem } from '../services/personalService'
import { stepsDone, suggestTheme } from '../utils/planning'
import EmptyState from './EmptyState'
import VisionArt from './VisionArt'

function GoalBoard({ uid, bigGoals, loose, setCards }) {
  const [title, setTitle] = useState('')
  const [theme, setTheme] = useState(null) // chosen with "Try another"
  const [actionError, setActionError] = useState('')
  const shown = theme ?? suggestTheme(title)
  const empty = bigGoals.length + loose.length === 0
  const newPlan = (
    <Link to="/plans/new" className={`btn ${empty ? 'btn-dark' : 'btn-secondary btn-block'}`}>
      New goal with a plan
    </Link>
  )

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
      const card = await addVisionCard(uid, title, shown)
      setCards((previous) => [...previous, card])
      setTitle('')
      setTheme(null)
    })
  }

  function handleRemove(card) {
    if (!window.confirm(`Remove "${card.title}" from your board?`)) return
    run(async () => {
      await removeItem(uid, 'vision', card.id)
      setCards((previous) => previous.filter((other) => other.id !== card.id))
    })
  }

  return (
    <>
      {actionError && <p className="status status-error">{actionError}</p>}
      <div className="columns board-columns">
      <div className="column">
      {empty ? (
        <EmptyState
          title="No big goals yet"
          message="Name one thing you want and get steps to reach it, or just add a picture of it."
          action={newPlan}
        />
      ) : (
      <ul className="vision-grid">
        {bigGoals.map(({ plan, theme: art, ...steps }) => (
          <li key={plan.id}>
            <Link to={`/plans/${plan.id}`} className="vision-card">
              <VisionArt theme={art} />
              <span>
                {plan.title}
                {stepsDone(steps).map((text) => (
                  <small key={text}>{text}</small>
                ))}
              </span>
            </Link>
          </li>
        ))}
        {loose.map((card) => (
          <li key={card.id}>
            <div className="vision-card">
              <VisionArt theme={card.theme} />
              <span>
                {card.title}
                <small>Picture only</small>
              </span>
            </div>
            <div className="board-actions">
              <Link to="/plans/new" state={{ cardId: card.id, title: card.title }} className="btn btn-small btn-secondary">
                Make a plan
              </Link>
              <button type="button" className="reward-remove" onClick={() => handleRemove(card)}>
                Remove
              </button>
            </div>
          </li>
        ))}
      </ul>
      )}
      </div>

      <div className="column board-side">
      {!empty && newPlan}
      <form className="card board-form" onSubmit={handleAdd}>
        <div className="form-field">
          <label htmlFor="vision-title">Add a picture</label>
          <input id="vision-title" value={title} maxLength={60} placeholder="My own flat, run 5 km" onChange={(event) => { setTitle(event.target.value); setTheme(null) }} />
        </div>
        {title.trim() && (
          <>
            <div className="vision-card vision-preview">
              <VisionArt theme={shown} />
              <span>{title}</span>
            </div>
            <button type="button" className="btn btn-secondary btn-block" onClick={() => setTheme((shown + 1) % 8)}>
              Try another picture
            </button>
          </>
        )}
        <button type="submit" className="btn btn-dark btn-block" disabled={!title.trim()}>
          Add to my board
        </button>
      </form>
      </div>
      </div>
    </>
  )
}

export default GoalBoard
