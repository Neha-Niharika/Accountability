// The steps of a big goal in a form, grouped by how often you do them. While a group
// has room, an empty row waits at its end: typing in it makes it a step of your own,
// with a new empty row below.
import { STEP_KINDS } from '../utils/planning'
import Select from './Select'

// `rows` has a list for each kind: { text, times, on, own?, goal? }. `own` rows were
// added here; `goal` is the goal an existing step already is.
function PlanSteps({ rows, onChange }) {
  function setRow(kind, index, values) {
    const list = [...rows[kind]]
    list[index] = { ...(list[index] ?? { times: 1, on: true, own: true }), ...values }
    // Cleared again, it goes back to being the empty row.
    while (list.at(-1)?.own && !list.at(-1).text) list.pop()
    onChange({ ...rows, [kind]: list })
  }

  return Object.entries(STEP_KINDS).map(([kind, { heading, name, max }]) => {
    const full = rows[kind].filter((row) => row.on).length >= max
    const list = full ? rows[kind] : [...rows[kind], { text: '', on: false, empty: true }]
    return (
      <div key={kind} className="step-group">
        <h2>
          {heading} <span className="muted">up to {max}</span>
        </h2>
        {list.map((row, index) => (
          <div key={index} className={`step-row${row.empty ? ' step-empty' : ''}`}>
            <input
              type="checkbox"
              checked={row.on}
              disabled={full && !row.on}
              aria-label={`Include ${row.text || 'this step'}`}
              onChange={() => setRow(kind, index, { on: !row.on })}
            />
            <input
              value={row.text}
              aria-label={row.empty ? `Add a ${name} step` : `Your ${name} step`}
              placeholder={row.empty ? `+ Add a ${name} step` : `Your ${name} step`}
              maxLength={100}
              onChange={(event) => setRow(kind, index, { text: event.target.value })}
            />
            {kind === 'weekly' && !row.empty && (
              <Select
                id={`step-times-${index}`}
                className="step-times"
                value={row.times}
                aria-label="How many days a week"
                onChange={(event) => setRow(kind, index, { times: Number(event.target.value) })}
              >
                {[1, 2, 3, 4, 5, 6, 7].map((times) => (
                  <option key={times} value={times}>
                    {times}× a week
                  </option>
                ))}
              </Select>
            )}
          </div>
        ))}
      </div>
    )
  })
}

export default PlanSteps
