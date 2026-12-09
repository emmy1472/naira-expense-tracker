import { useState, type FormEvent } from 'react'
import { CATEGORIES, uid, type Transaction, type TxType } from './lib'

interface Props {
  initial: Transaction | null
  onSave: (t: Transaction) => void
  onCancel: () => void
}

const today = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function TransactionForm({ initial, onSave, onCancel }: Props) {
  const [type, setType] = useState<TxType>(initial?.type ?? 'expense')
  const [amount, setAmount] = useState(initial ? String(initial.amount) : '')
  const [category, setCategory] = useState(initial?.category ?? CATEGORIES.expense[0])
  const [date, setDate] = useState(initial?.date ?? today())
  const [note, setNote] = useState(initial?.note ?? '')
  const [error, setError] = useState('')

  function switchType(t: TxType) {
    setType(t)
    setCategory(CATEGORIES[t][0])
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    const value = Number(amount)
    if (!Number.isFinite(value) || value <= 0) return setError('Enter an amount greater than zero.')
    if (!date) return setError('Pick a date.')
    setError('')
    onSave({ id: initial?.id ?? uid(), type, amount: Math.round(value * 100) / 100, category, date, note: note.trim() })
    if (!initial) {
      setAmount('')
      setNote('')
    }
  }

  return (
    <form onSubmit={submit} className="form" noValidate>
      <div className="seg full" role="group" aria-label="Type">
        <button type="button" className={type === 'expense' ? 'on' : ''} onClick={() => switchType('expense')}>
          Expense
        </button>
        <button type="button" className={type === 'income' ? 'on' : ''} onClick={() => switchType('income')}>
          Income
        </button>
      </div>

      <label>
        <span>Amount (₦)</span>
        <input type="number" inputMode="decimal" min="0" step="any" placeholder="e.g. 5000" value={amount} onChange={(e) => setAmount(e.target.value)} />
      </label>

      <label>
        <span>Category</span>
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          {CATEGORIES[type].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>

      <label>
        <span>Date</span>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </label>

      <label>
        <span>Note</span>
        <input type="text" maxLength={80} placeholder="What was it for?" value={note} onChange={(e) => setNote(e.target.value)} />
      </label>

      {error && <p className="error small">{error}</p>}

      <div className="form-actions">
        <button type="submit" className="primary">
          {initial ? 'Save changes' : 'Add'}
        </button>
        {initial && (
          <button type="button" className="ghost" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  )
}
