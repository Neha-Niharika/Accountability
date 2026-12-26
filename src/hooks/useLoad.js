import { useEffect, useState } from 'react'
import { getFirestoreErrorMessage } from '../services/goalService'

// Runs `load()` and again whenever `key` changes.
// Usage: const { data, setData, loading, error } = useLoad(`rewards|${uid}`, () => getRewards(uid), [])
export function useLoad(key, load, empty) {
  const [result, setResult] = useState({ key: null, data: empty, error: '' })

  useEffect(() => {
    let ignore = false
    load()
      .then((data) => {
        if (!ignore) setResult({ key, data, error: '' })
      })
      .catch((firestoreError) => {
        if (!ignore) setResult({ key, data: empty, error: getFirestoreErrorMessage(firestoreError) })
      })
    return () => {
      ignore = true
    }
    // `load` and `empty` are new on every render; `key` says when the request changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  function setData(update) {
    setResult((previous) => ({ ...previous, data: update(previous.data) }))
  }

  return { data: result.data, setData, loading: result.key !== key, error: result.error }
}
