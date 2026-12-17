import { useCallback, useEffect, useState } from 'react'
import { fetchOrganizationDetail, type AccessTokenSource, type OrganizationDetail } from './organization-detail'

export type OrganizationDetailState = {
  status: 'loading' | 'ready' | 'error'
  data?: OrganizationDetail
  retry: () => void
}

export function useOrganizationDetail(id: string, getAccessToken?: AccessTokenSource): OrganizationDetailState {
  const [result, setResult] = useState<{ status: 'loading' | 'ready' | 'error'; data?: OrganizationDetail }>({
    status: 'loading',
  })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setResult({ status: 'loading' })
    fetchOrganizationDetail(id, { signal: controller.signal, getAccessToken }).then(
      (data) => {
        if (!controller.signal.aborted) setResult({ status: 'ready', data })
      },
      () => {
        if (!controller.signal.aborted) setResult({ status: 'error' })
      },
    )
    return () => controller.abort()
  }, [id, attempt, getAccessToken])

  const retry = useCallback(() => setAttempt((n) => n + 1), [])
  return { ...result, retry }
}
