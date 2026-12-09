import { useState, type FormEvent } from 'react'
import clsx from 'clsx'
import { CATEGORIES, uid, type Transaction, type TxType } from './lib'
import { CATEGORY_ICONS } from './icons'
import { Button, field } from './ui'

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
      <div className="grid grid-cols-2 gap-2" role="group" aria-label="Type">
        <Button type="button" tone={type === 'expense' ? 'pink' : 'plain'} onClick={() => switchType('expense')}>
          Spent
        </Button>
        <Button type="button" tone={type === 'income' ? 'lime' : 'plain'} onClick={() => switchType('income')}>
          Received
        </Button>
      </div>

      <label className="block">
        <span className="mb-1.5 block text-[13px] font-bold">How much?</span>
        <div className="flex items-center rounded-lg border-[2.5px] border-line bg-card focus-within:shadow-[var(--shadow-hard-sm)]">
          <span className="grid h-14 w-12 flex-none place-items-center border-r-[2.5px] border-line bg-sun text-[22px] font-bold text-[#111]">₦</span>
          <input
            type="number"
            inputMode="decimal"
            min="0"
            step="any"
            placeholder="0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="h-14 w-full bg-transparent px-3 font-mono text-[24px] font-bold outline-none placeholder:text-dim"
          />
        </div>
      </label>

      <fieldset>
        <legend className="mb-1.5 text-[13px] font-bold">Category</legend>
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES[type].map((c) => {
            const Icon = CATEGORY_ICONS[c] ?? CATEGORY_ICONS.Other
            const on = category === c
            return (
              <button
                type="button"
                key={c}
                onClick={() => setCategory(c)}
                aria-pressed={on}
                className={clsx(
                  'inline-flex h-8 items-center gap-1.5 rounded-full border-2 border-line px-2.5 text-[12.5px] font-bold transition-colors',
                  on ? (type === 'income' ? 'bg-lime text-[#111]' : 'bg-pink text-[#111]') : 'bg-card hover:bg-sun hover:text-[#111]',
                )}
              >
                <Icon size={13} strokeWidth={2.5} /> {c}
              </button>
            )
          })}
        </div>
      </fieldset>

      <div className="grid grid-cols-[1fr_1.3fr] gap-2">
        <label className="block">
          <span className="mb-1.5 block text-[13px] font-bold">Date</span>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={clsx(field, 'px-2 font-mono text-[13px]')} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[13px] font-bold">Note</span>
          <input type="text" maxLength={80} placeholder="e.g. Suya" value={note} onChange={(e) => setNote(e.target.value)} className={field} />
        </label>
      </div>

      {error && <p className="rounded-lg border-2 border-line bg-red px-3 py-2 text-[13px] font-bold text-[#111]">{error}</p>}

      <div className="flex gap-2">
        <Button type="submit" tone="ink" className="h-12 flex-1 text-[15px]">
          {initial ? 'Save changes' : 'Add it'}
        </Button>
        {initial && (
          <Button type="button" className="h-12" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  )
}
