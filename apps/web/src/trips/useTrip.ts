import { useCallback, useEffect, useState } from 'react'
import { getTrip } from './api'
import type { Activity, Trip } from './types'

export type TripStatus = 'loading' | 'error' | 'ready'

export function useTrip(id: string) {
  const [status, setStatus] = useState<TripStatus>('loading')
  const [trip, setTrip] = useState<Trip | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    getTrip(id, controller.signal)
      .then((loaded) => {
        setTrip(loaded)
        setStatus('ready')
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatus('error')
      })
    return () => controller.abort()
  }, [id, attempt])

  const reload = useCallback(() => {
    setStatus('loading')
    setAttempt((n) => n + 1)
  }, [])

  const appendActivity = useCallback((dayIndex: number, activity: Activity) => {
    setTrip(
      (current) =>
        current && {
          ...current,
          days: current.days.map((day, i) =>
            i === dayIndex ? { ...day, activities: [...day.activities, activity] } : day,
          ),
        },
    )
  }, [])

  return { status, trip, reload, appendActivity }
}
