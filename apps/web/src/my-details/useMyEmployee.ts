import { useCallback, useEffect, useState } from 'react'
import { getMyEmployee, NotFoundError, updateMyContact } from './employeeApi'
import type { ContactDetails, EmployeeSelfView } from './types'

export type MyEmployeeStatus = 'loading' | 'error' | 'not-found' | 'ready'

export function useMyEmployee() {
  const [status, setStatus] = useState<MyEmployeeStatus>('loading')
  const [employee, setEmployee] = useState<EmployeeSelfView | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let live = true
    getMyEmployee().then(
      (value) => {
        if (!live) return
        setEmployee(value)
        setStatus('ready')
      },
      (err: unknown) => {
        if (live) setStatus(err instanceof NotFoundError ? 'not-found' : 'error')
      },
    )
    return () => {
      live = false
    }
  }, [attempt])

  const retry = useCallback(() => {
    setStatus('loading')
    setAttempt((n) => n + 1)
  }, [])

  const saveContact = useCallback(async (contact: ContactDetails) => {
    setEmployee(await updateMyContact(contact))
  }, [])

  return { status, employee, retry, saveContact }
}
