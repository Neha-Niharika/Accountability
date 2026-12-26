// Your counter goals, with changes shown at once and saved behind.
import { useState } from 'react'
import { deleteCounter, getCounters, saveCounterDay } from '../services/counterService'
import { getFirestoreErrorMessage } from '../services/goalService'
import { countOn } from '../utils/counters'
import { useLoad } from './useLoad'

export function useCounters(uid) {
  const { data: saved, setData: setSaved, loading, error } = useLoad(`counters|${uid}`, () => getCounters(uid), [])
  const [actionError, setActionError] = useState('')

  // Changes one day of one counter, adding the counter if it isn't saved yet.
  function putDay(counter, dateKey, amount) {
    setSaved((previous) => {
      const current = previous.find((other) => other.id === counter.id) ?? counter
      const next = { ...current, days: { ...current.days, [dateKey]: amount } }
      return [...previous.filter((other) => other.id !== counter.id), next]
    })
  }

  async function setDay(counter, dateKey, amount) {
    const before = countOn(counter, dateKey)
    setActionError('')
    putDay(counter, dateKey, amount)
    try {
      await saveCounterDay(uid, counter, dateKey, amount)
    } catch (firestoreError) {
      putDay(counter, dateKey, before)
      setActionError(getFirestoreErrorMessage(firestoreError))
    }
  }

  async function remove(counter) {
    setActionError('')
    try {
      await deleteCounter(uid, counter.id)
      setSaved((previous) => previous.filter((other) => other.id !== counter.id))
    } catch (firestoreError) {
      setActionError(getFirestoreErrorMessage(firestoreError))
    }
  }

  return { saved, loading, error, actionError, setDay, remove }
}
