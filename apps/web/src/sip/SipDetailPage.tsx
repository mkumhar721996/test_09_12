import { useCallback, useEffect, useState } from 'react'
import { fetchSipPlan, type SipPlan } from '../marketData'
import { navigate } from '../navigate'
import { ErrorState, LoadingState } from '../dashboard/states'
import SipChart from './SipChart'

const MIN_AMOUNT = 25
const TOAST_MS = 3000
const usd = (n: number) => `$${n.toLocaleString('en-US')}`

type Props = { loadSipPlan?: () => Promise<SipPlan> }

export default function SipDetailPage({ loadSipPlan = fetchSipPlan }: Props) {
  const [plan, setPlan] = useState<SipPlan | null>(null)
  const [failed, setFailed] = useState(false)
  const [retrying, setRetrying] = useState(false)
  const [paused, setPaused] = useState(false)
  const [monthly, setMonthly] = useState<number | null>(null)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const [invalid, setInvalid] = useState(false)
  const [toast, setToast] = useState('')

  const load = useCallback(async () => {
    try {
      setPlan(await loadSipPlan())
      setFailed(false)
    } catch {
      setFailed(true)
    }
  }, [loadSipPlan])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), TOAST_MS)
    return () => clearTimeout(t)
  }, [toast])

  const retry = async () => {
    setRetrying(true)
    await load()
    setRetrying(false)
  }

  const amount = monthly ?? plan?.monthly ?? 0

  const togglePause = () => {
    const next = !paused
    setPaused(next)
    setToast(next ? `SIP paused. No debit on ${plan?.nextDebit}` : `SIP resumed. Next debit ${plan?.nextDebit}`)
  }

  const openEdit = () => {
    setDraft(String(amount))
    setInvalid(false)
    setEditing(true)
  }

  const save = () => {
    const v = parseFloat(draft)
    if (!(v >= MIN_AMOUNT)) {
      setInvalid(true)
      return
    }
    setMonthly(v)
    setEditing(false)
    setToast(`Monthly amount updated to ${usd(v)}`)
  }

  const last = plan ? plan.invested.length - 1 : 0
  const gain = plan ? ((plan.value[last] - plan.invested[last]) / plan.invested[last]) * 100 : 0

  return (
    <div className="page stack-lg">
      <nav aria-label="Breadcrumb">
        <ol className="breadcrumb">
          <li>
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault()
                navigate('/')
              }}
            >
              Overview
            </a>
          </li>
          <li aria-current="page">SIP detail</li>
        </ol>
      </nav>

      <div className="page-header">
        <div className="stack-sm">
          <h1 className="page-title">SIP detail</h1>
          {plan && (
            <p className="text-muted text-sm">
              {plan.fund}, monthly SIP{' '}
              <span className={`badge ${paused ? 'badge-warning' : 'badge-success'}`}>{paused ? 'Paused' : 'Active'}</span>
            </p>
          )}
        </div>
        {plan && (
          <div className="page-actions">
            <button className="btn btn-secondary" type="button" onClick={togglePause}>
              {paused ? 'Resume SIP' : 'Pause SIP'}
            </button>
            <button className="btn btn-primary" type="button" onClick={openEdit}>
              Edit amount
            </button>
          </div>
        )}
      </div>

      {!plan && !failed && <LoadingState />}
      {failed && <ErrorState onRetry={() => void retry()} retrying={retrying} />}

      {plan && (
        <>
          <div className="grid-auto">
            <div className="card stat">
              <span className="stat-label">Monthly amount</span>
              <span className="stat-value">{usd(amount)}</span>
            </div>
            <div className="card stat">
              <span className="stat-label">Next debit</span>
              <span className="stat-value">{plan.nextDebit}</span>
            </div>
            <div className="card stat">
              <span className="stat-label">Total invested</span>
              <span className="stat-value">{usd(plan.invested[last])}</span>
              <span className="stat-delta gain">
                Current value {usd(plan.value[last])} (+{gain.toFixed(1)}%)
              </span>
            </div>
          </div>

          <section className="card stack-sm">
            <h2 className="text-lg">Value over time</h2>
            <SipChart plan={plan} />
          </section>

          <section className="stack-sm">
            <h2 className="text-xl">Past instalments</h2>
            <div className="table-wrap">
              <table className="table" aria-label="Past SIP instalments">
                <thead>
                  <tr>
                    <th scope="col">Date</th>
                    <th scope="col" className="num">Amount</th>
                    <th scope="col" className="num">Units</th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {plan.instalments.map((i) => (
                    <tr key={i.date}>
                      <td>{i.date}</td>
                      <td className="num">{usd(i.amount)}</td>
                      <td className="num">{i.units.toFixed(2)}</td>
                      <td>
                        <span className="badge badge-success">{i.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {editing && plan && (
        <>
          <div className="backdrop" onClick={() => setEditing(false)} />
          <div className="modal card stack" role="dialog" aria-modal="true" aria-labelledby="edit-sip-h">
            <h2 id="edit-sip-h" className="text-xl">Edit monthly amount</h2>
            <div className="field">
              <label htmlFor="sip-amount-input">Monthly amount (USD)</label>
              <input
                className="input"
                id="sip-amount-input"
                type="number"
                min={MIN_AMOUNT}
                step={25}
                value={draft}
                autoFocus
                aria-invalid={invalid}
                aria-describedby={invalid ? 'sip-amount-error' : 'sip-amount-hint'}
                onChange={(e) => setDraft(e.target.value)}
              />
              <span className="field-hint" id="sip-amount-hint">
                The new amount applies from the next debit on {plan.nextDebit}.
              </span>
              {invalid && (
                <span className="field-error" id="sip-amount-error" role="alert">
                  Enter an amount of at least ${MIN_AMOUNT}.
                </span>
              )}
            </div>
            <div className="form-actions cluster">
              <button className="btn btn-secondary" type="button" onClick={() => setEditing(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" type="button" onClick={save}>
                Save changes
              </button>
            </div>
          </div>
        </>
      )}

      {toast && (
        <div data-toast role="status">
          <span>{toast}</span>
        </div>
      )}
    </div>
  )
}
