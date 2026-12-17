import { useCallback, useEffect, useState } from 'react'
import { fetchOrganizationDetail, type OrganizationDetail } from './organization-detail'

export type OrganizationDetailState = {
  status: 'loading' | 'ready' | 'error'
  data?: OrganizationDetail
  retry: () => void
}

export function useOrganizationDetail(id: string): OrganizationDetailState {
  const [result, setResult] = useState<{ status: 'loading' | 'ready' | 'error'; data?: OrganizationDetail }>({
    status: 'loading',
  })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setResult({ status: 'loading' })
    fetchOrganizationDetail(id, controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setResult({ status: 'ready', data })
      },
      () => {
        if (!controller.signal.aborted) setResult({ status: 'error' })
      },
    )
    return () => controller.abort()
  }, [id, attempt])

  const retry = useCallback(() => setAttempt((n) => n + 1), [])
  return { ...result, retry }
}
