// Your answer to male or female. `sex` is null when not answered, undefined
// while loading or if it couldn't be read.
import { useEffect, useState } from 'react'
import { getSex, saveSex } from '../services/personalService'
import { useAuth } from './useAuth'

export function useProfile() {
  const { user } = useAuth()
  const [sex, setSex] = useState(undefined)

  useEffect(() => {
    let ignore = false
    getSex(user.uid)
      .then((value) => {
        if (!ignore) setSex(value)
      })
      .catch(() => {})
    return () => {
      ignore = true
    }
  }, [user.uid])

  async function choose(value) {
    await saveSex(user.uid, value)
    setSex(value)
  }

  return { sex, choose }
}
