import { useState, type FormEvent } from 'react'
import clsx from 'clsx'
import { CATEGORIES, uid, type Transaction, type TxType } from './lib'
import { Button, Label, field } from './ui'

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
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div className="grid grid-cols-2 border border-rule" role="group" aria-label="Type">
        {(['expense', 'income'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => switchType(t)}
            className={clsx('h-9 text-[13px] capitalize first:border-r first:border-rule', type === t ? 'bg-ink text-sheet' : 'text-ink-2 hover:bg-rule-2')}
          >
            {t === 'expense' ? 'Money out' : 'Money in'}
          </button>
        ))}
      </div>

      <label className="block">
        <Label className="mb-1.5">Amount</Label>
        <div className="flex h-14 items-center gap-1 border-b border-ink focus-within:border-signal">
          <span className="font-display text-[30px] text-mute">₦</span>
          <input
            type="number"
            inputMode="decimal"
            min="0"
            step="any"
            placeholder="0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full bg-transparent font-mono text-[28px] tabular-nums outline-none placeholder:text-rule"
          />
        </div>
      </label>

      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <Label className="mb-1.5">Category</Label>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className={field}>
            {CATEGORIES[type].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <Label className="mb-1.5">Date</Label>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={clsx(field, 'font-mono text-[12.5px]')} />
        </label>
      </div>

      <label className="block">
        <Label className="mb-1.5">Note</Label>
        <input type="text" maxLength={80} placeholder="What was it for?" value={note} onChange={(e) => setNote(e.target.value)} className={field} />
      </label>

      {error && <p className="border-l-2 border-loss pl-3 text-[13px] text-loss">{error}</p>}

      <div className="flex gap-2 pt-1">
        <Button type="submit" variant="ink" className="h-10 flex-1">
          {initial ? 'Save changes' : 'Record entry'}
        </Button>
        {initial && (
          <Button type="button" variant="quiet" className="h-10" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  )
}
