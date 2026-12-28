// The create/edit goal form. Validation, the saving state and errors live here;
// the page decides what "submit" means through the onSubmit prop.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getFirestoreErrorMessage } from '../services/goalService'
import { FREQUENCY_LABELS, GOAL_CATEGORIES, STATUS_LABELS } from '../utils/constants'
import { toDateKey } from '../utils/dates'
import { MAX_MINIMUM_GOALS } from '../utils/minimum'
import { MAX_GOAL_DESCRIPTION_LENGTH, MAX_GOAL_TITLE_LENGTH, validateGoal } from '../utils/validation'
import FormField from './FormField'

function emptyGoalValues() {
  return {
    title: '',
    description: '',
    category: '',
    frequency: 'daily',
    timesPerWeek: '1',
    inMinimum: false,
    startDate: toDateKey(new Date()),
    endDate: '',
    status: 'active',
  }
}

// `minimumCount`: how many other active goals are already in the daily minimum.
function GoalForm({ initialValues, minimumCount, showStatus = false, submitLabel, submittingLabel, cancelTo, onSubmit }) {
  // The function form of useState runs only on the first render.
  const [values, setValues] = useState(() => initialValues ?? emptyGoalValues())
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const minimumFull = !values.inMinimum && minimumCount >= MAX_MINIMUM_GOALS

  function handleChange(event) {
    const { name, type, checked } = event.target
    const value = type === 'checkbox' ? checked : event.target.value
    setValues((previous) => ({ ...previous, [name]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setServerError('')

    const validationErrors = validateGoal(values)
    setErrors(validationErrors)
    if (Object.keys(validationErrors).length > 0) return

    setSubmitting(true)
    try {
      // On success the page navigates away, so we don't reset `submitting`.
      await onSubmit(values)
    } catch (error) {
      setServerError(getFirestoreErrorMessage(error))
      setSubmitting(false)
    }
  }

  return (
    <form className="card goal-form" onSubmit={handleSubmit} noValidate>
      {serverError && <p className="status status-error">{serverError}</p>}

      <div className="goal-form-what">
      <FormField
        label="Title"
        name="title"
        value={values.title}
        onChange={handleChange}
        error={errors.title}
        autoComplete="off"
        maxLength={MAX_GOAL_TITLE_LENGTH}
      />
      <FormField
        label="Description (optional)"
        name="description"
        as="textarea"
        rows={3}
        value={values.description}
        onChange={handleChange}
        error={errors.description}
        maxLength={MAX_GOAL_DESCRIPTION_LENGTH}
      />
      <p className="char-count muted">
        {values.description.length}/{MAX_GOAL_DESCRIPTION_LENGTH}
      </p>
      </div>

      <div className="goal-form-when">
      <div className="form-row">
        <FormField
          label="Category"
          name="category"
          as="select"
          value={values.category}
          onChange={handleChange}
          error={errors.category}
        >
          <option value="">Choose a category</option>
          {GOAL_CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </FormField>
        <FormField
          label="Frequency"
          name="frequency"
          as="select"
          value={values.frequency}
          onChange={handleChange}
          error={errors.frequency}
        >
          {Object.entries(FREQUENCY_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
          {/* Only steps of a big goal are made to be done once. */}
          {initialValues?.frequency === 'once' && <option value="once">Once</option>}
        </FormField>
      </div>

      {values.frequency === 'weekly' && (
        <FormField
          label="Days per week"
          name="timesPerWeek"
          as="select"
          value={values.timesPerWeek}
          onChange={handleChange}
          error={errors.timesPerWeek}
        >
          {[1, 2, 3, 4, 5, 6, 7].map((times) => (
            <option key={times} value={times}>
              {times}
            </option>
          ))}
        </FormField>
      )}

      {values.frequency === 'daily' && (
        <label className="check-field">
          <input
            type="checkbox"
            name="inMinimum"
            checked={values.inMinimum}
            onChange={handleChange}
            disabled={minimumFull}
          />
          <span>
            Part of my daily minimum
            <span className="check-field-help muted">
              {minimumFull
                ? `You already have ${MAX_MINIMUM_GOALS}. Take one out to add this.`
                : `Up to ${MAX_MINIMUM_GOALS} goals. When you have any, only these keep your streak.`}
            </span>
          </span>
        </label>
      )}

      <div className="form-row">
        <FormField
          label="Start date"
          name="startDate"
          type="date"
          value={values.startDate}
          onChange={handleChange}
          error={errors.startDate}
        />
        <FormField
          label="End date (optional)"
          name="endDate"
          type="date"
          min={values.startDate}
          value={values.endDate}
          onChange={handleChange}
          error={errors.endDate}
        />
      </div>

      {showStatus && (
        <FormField
          label="Status"
          name="status"
          as="select"
          value={values.status}
          onChange={handleChange}
          error={errors.status}
        >
          {Object.entries(STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </FormField>
      )}
      </div>

      <div className="form-actions">
        <Link to={cancelTo} className="btn btn-secondary">
          Cancel
        </Link>
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? submittingLabel : submitLabel}
        </button>
      </div>
    </form>
  )
}

export default GoalForm
