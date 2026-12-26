// Set the group's shared reward and punishment, and the share of the week
// everyone must reach. The samples fill a field in one tap; anything can be
// typed. Leaving both empty and saving removes them.
import { useState } from 'react'
import { getFirestoreErrorMessage } from '../services/goalService'
import { GROUP_PERCENT_NEEDED, SAMPLE_PUNISHMENTS, SAMPLE_REWARDS } from '../utils/constants'
import { validateStakes } from '../utils/validation'
import FormField from './FormField'

function initialValues(stakes) {
  return {
    reward: stakes?.reward ?? '',
    punishment: stakes?.punishment ?? '',
    need: String(stakes?.need ?? GROUP_PERCENT_NEEDED),
  }
}

function StakesForm({ stakes, onSubmit, heading = 'Rewards and punishments', help, idPrefix = 'stakes-' }) {
  const [values, setValues] = useState(() => initialValues(stakes))
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const saved = initialValues(stakes)
  const changed = Object.keys(values).some((name) => values[name].trim() !== saved[name])

  function setValue(name, value) {
    setValues((previous) => ({ ...previous, [name]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setServerError('')

    const validationErrors = validateStakes(values)
    setErrors(validationErrors)
    if (Object.keys(validationErrors).length > 0) return

    setSubmitting(true)
    try {
      await onSubmit(values)
    } catch (error) {
      setServerError(getFirestoreErrorMessage(error))
    } finally {
      setSubmitting(false)
    }
  }

  function renderSamples(name, samples) {
    return (
      <div className="chip-row" role="group" aria-label={`Sample ${name}s`}>
        {samples.map((sample) => (
          <button
            key={sample}
            type="button"
            className="chip"
            aria-pressed={values[name] === sample}
            onClick={() => setValue(name, sample)}
          >
            {sample}
          </button>
        ))}
      </div>
    )
  }

  return (
    <form className="group-form stakes-form" onSubmit={handleSubmit} noValidate>
      <h3>{heading}</h3>
      {help && <p className="muted">{help}</p>}
      {serverError && <p className="status status-error page-status">{serverError}</p>}

      <FormField
        label="Everyone must reach (%)"
        name="need"
        id={`${idPrefix}need`}
        type="number"
        inputMode="numeric"
        min={1}
        max={100}
        value={values.need}
        onChange={(event) => setValue('need', event.target.value)}
        error={errors.need}
      />

      <FormField
        label="Shared reward"
        name="reward"
        id={`${idPrefix}reward`}
        value={values.reward}
        onChange={(event) => setValue('reward', event.target.value)}
        error={errors.reward}
        maxLength={60}
        placeholder="e.g. Hot chocolate"
      />
      {renderSamples('reward', SAMPLE_REWARDS)}

      <FormField
        label="Shared punishment"
        name="punishment"
        id={`${idPrefix}punishment`}
        value={values.punishment}
        onChange={(event) => setValue('punishment', event.target.value)}
        error={errors.punishment}
        maxLength={60}
        placeholder="e.g. Skip tea for 7 days"
      />
      {renderSamples('punishment', SAMPLE_PUNISHMENTS)}

      <button type="submit" className="btn btn-secondary btn-block" disabled={submitting || !changed}>
        {submitting ? 'Saving…' : 'Save'}
      </button>
    </form>
  )
}

export default StakesForm
