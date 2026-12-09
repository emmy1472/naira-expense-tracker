import { useEffect, useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Download, Pencil, Search, Trash2 } from 'lucide-react'
import clsx from 'clsx'
import { TransactionForm } from './TransactionForm'
import { byCategory, monthKey, monthLabel, monthlySeries, naira, sampleData, toCsv, totals, type Transaction, type TxType } from './lib'
import { Button, Label, SectionHead } from './ui'

const STORAGE_KEY = 'naira-tracker:v1'

function load(): Transaction[] {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (raw === null) return sampleData() // first visit
  try {
    return JSON.parse(raw) as Transaction[]
  } catch {
    return []
  }
}

const thisMonth = () => new Date().toISOString().slice(0, 7)
const compact = (n: number) => '₦' + new Intl.NumberFormat('en', { notation: 'compact' }).format(n)
const today = new Date().toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short' }).toUpperCase()

export default function App() {
  const [txs, setTxs] = useState<Transaction[]>(load)
  const [month, setMonth] = useState(thisMonth)
  const [filter, setFilter] = useState<'all' | TxType>('all')
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState<Transaction | null>(null)

  useEffect(() => localStorage.setItem(STORAGE_KEY, JSON.stringify(txs)), [txs])

  const monthTxs = useMemo(() => txs.filter((t) => monthKey(t.date) === month), [txs, month])
  const summary = useMemo(() => totals(monthTxs), [monthTxs])
  const categories = useMemo(() => byCategory(monthTxs), [monthTxs])
  const series = useMemo(() => monthlySeries(txs, month, 6), [txs, month])

  const visible = monthTxs
    .filter((t) => filter === 'all' || t.type === filter)
    .filter((t) => `${t.note} ${t.category}`.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => b.date.localeCompare(a.date))

  const months = useMemo(() => {
    const set = new Set(txs.map((t) => monthKey(t.date)))
    set.add(thisMonth())
    return [...set].sort().reverse()
  }, [txs])

  function save(t: Transaction) {
    setTxs((prev) => (prev.some((p) => p.id === t.id) ? prev.map((p) => (p.id === t.id ? t : p)) : [t, ...prev]))
    setEditing(null)
    setMonth(monthKey(t.date))
  }

  function remove(id: string) {
    if (confirm('Delete this transaction?')) setTxs((prev) => prev.filter((t) => t.id !== id))
  }

  function exportCsv() {
    const blob = new Blob([toCsv(visible)], { type: 'text/csv' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `transactions-${month}.csv`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  function reset(kind: 'sample' | 'empty') {
    if (confirm(kind === 'sample' ? 'Replace all data with sample data?' : 'Delete all transactions?')) setTxs(kind === 'sample' ? sampleData() : [])
  }

  const savingsRate = summary.income > 0 ? Math.round((summary.balance / summary.income) * 100) : null
  const topCategory = categories[0]?.value ?? 1

  return (
    <div className="grain min-h-screen">
      <div className="mx-auto max-w-[1180px] px-5 pb-16 sm:px-8">
        {/* Masthead */}
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-ink pb-4 pt-8">
          <div>
            <p className="font-mono text-[11px] tracking-[0.14em] text-mute">{today} · PERSONAL FINANCE · NGN</p>
            <h1 className="font-display text-[44px] leading-none tracking-tight sm:text-[56px]">
              The Ledger<span className="text-signal">.</span>
            </h1>
          </div>
          <label className="flex items-center gap-2">
            <Label>Period</Label>
            <select
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="h-9 rounded-md border border-rule bg-sheet px-2.5 font-mono text-[12.5px] outline-none focus:border-ink-2"
            >
              {months.map((m) => (
                <option key={m} value={m}>
                  {monthLabel(m)}
                </option>
              ))}
            </select>
          </label>
        </header>

        {/* Figures */}
        <section className="grid grid-cols-2 border-b border-rule md:grid-cols-4">
          <Figure label="Income" value={naira.format(summary.income)} tone="gain" />
          <Figure label="Spent" value={naira.format(summary.expense)} tone="loss" />
          <Figure label="Balance" value={naira.format(summary.balance)} tone={summary.balance >= 0 ? 'ink' : 'loss'} />
          <Figure label="Kept" value={savingsRate === null ? '—' : `${savingsRate}%`} note="of income saved" tone="ink" />
        </section>

        <div className="grid gap-x-10 gap-y-12 pt-10 lg:grid-cols-[320px_1fr]">
          {/* Entry */}
          <aside>
            <SectionHead index="01" title={editing ? 'Edit entry' : 'New entry'} />
            <TransactionForm key={editing?.id ?? 'new'} initial={editing} onSave={save} onCancel={() => setEditing(null)} />
          </aside>

          {/* Analysis */}
          <div className="grid gap-12 md:grid-cols-2">
            <section>
              <SectionHead index="02" title="Where it went" />
              {categories.length === 0 ? (
                <p className="py-8 font-mono text-[11px] text-mute">no spending this month</p>
              ) : (
                <ol className="space-y-3">
                  {categories.map((c, i) => (
                    <li key={c.name}>
                      <div className="flex items-baseline justify-between gap-3 text-[13.5px]">
                        <span>
                          <span className="mr-2 font-mono text-[10.5px] text-mute">{String(i + 1).padStart(2, '0')}</span>
                          {c.name}
                        </span>
                        <span className="font-mono text-[12.5px] tabular-nums">{naira.format(c.value)}</span>
                      </div>
                      <div className="mt-1.5 h-[3px] bg-rule-2">
                        <div className={clsx('h-full', i === 0 ? 'bg-signal' : 'bg-ink-2')} style={{ width: `${(c.value / topCategory) * 100}%` }} />
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </section>

            <section>
              <SectionHead
                index="03"
                title="Six months"
                right={
                  <span className="flex gap-3 font-mono text-[10.5px] text-mute">
                    <span className="flex items-center gap-1.5">
                      <i className="h-2 w-2 bg-signal" /> in
                    </span>
                    <span className="flex items-center gap-1.5">
                      <i className="h-2 w-2 bg-ink" /> out
                    </span>
                  </span>
                }
              />
              <ResponsiveContainer width="100%" height={230}>
                <BarChart data={series} margin={{ left: -12, right: 0, top: 4 }} barGap={2}>
                  <CartesianGrid vertical={false} stroke="var(--color-rule)" />
                  <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'var(--color-mute)', fontFamily: 'var(--font-mono)' }} />
                  <YAxis tickFormatter={compact} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'var(--color-mute)', fontFamily: 'var(--font-mono)' }} />
                  <Tooltip
                    cursor={{ fill: 'var(--color-rule-2)' }}
                    formatter={(v) => naira.format(Number(v))}
                    contentStyle={{ background: 'var(--color-sheet)', border: '1px solid var(--color-rule)', borderRadius: 4, fontSize: 12, fontFamily: 'var(--font-mono)' }}
                  />
                  <Bar dataKey="income" name="In" fill="var(--color-signal)" maxBarSize={18} />
                  <Bar dataKey="expense" name="Out" fill="var(--color-ink)" maxBarSize={18} />
                </BarChart>
              </ResponsiveContainer>
            </section>
          </div>
        </div>

        {/* Ledger */}
        <section className="pt-14">
          <SectionHead
            index="04"
            title={`Entries · ${monthLabel(month)}`}
            right={<span className="font-mono text-[11px] text-mute">{String(visible.length).padStart(2, '0')} rows</span>}
          />
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <label className="flex h-9 w-full items-center gap-2 rounded-md border border-rule bg-sheet px-2.5 text-ink-2 focus-within:border-ink-2 sm:w-60">
              <Search size={15} aria-hidden />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search entries"
                aria-label="Search entries"
                className="w-full bg-transparent text-[13px] text-ink outline-none placeholder:text-mute"
              />
            </label>
            <div className="flex border border-rule" role="group" aria-label="Filter by type">
              {(['all', 'income', 'expense'] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={clsx(
                    'h-9 border-r border-rule px-3.5 text-[12.5px] capitalize last:border-r-0',
                    filter === f ? 'bg-ink text-sheet' : 'text-ink-2 hover:bg-rule-2',
                  )}
                >
                  {f}
                </button>
              ))}
            </div>
            <Button className="ml-auto" onClick={exportCsv} disabled={!visible.length}>
              <Download size={15} /> Export CSV
            </Button>
          </div>

          {visible.length === 0 ? (
            <p className="border-y border-rule py-10 text-center font-mono text-[11px] text-mute">no entries match</p>
          ) : (
            <table className="w-full border-collapse text-[13.5px]">
              <thead>
                <tr className="border-y border-ink text-left">
                  <th className="py-2 pr-4 font-normal"><Label>Date</Label></th>
                  <th className="py-2 pr-4 font-normal"><Label>Description</Label></th>
                  <th className="hidden py-2 pr-4 font-normal sm:table-cell"><Label>Category</Label></th>
                  <th className="py-2 text-right font-normal"><Label>Amount</Label></th>
                  <th className="w-20" />
                </tr>
              </thead>
              <tbody>
                {visible.map((t) => (
                  <tr key={t.id} className="group border-b border-rule hover:bg-sheet">
                    <td className="py-3 pr-4 font-mono text-[12px] whitespace-nowrap text-ink-2">
                      {new Date(t.date + 'T12:00').toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                    </td>
                    <td className="py-3 pr-4">
                      {t.note || t.category}
                      <div className="text-[12px] text-mute sm:hidden">{t.category}</div>
                    </td>
                    <td className="hidden py-3 pr-4 text-ink-2 sm:table-cell">{t.category}</td>
                    <td className={clsx('py-3 text-right font-mono text-[13px] whitespace-nowrap tabular-nums', t.type === 'income' ? 'text-signal' : 'text-ink')}>
                      {t.type === 'income' ? '+' : '−'}
                      {naira.format(t.amount)}
                    </td>
                    <td className="py-3 text-right whitespace-nowrap">
                      <button onClick={() => setEditing(t)} className="p-1.5 text-mute hover:text-ink" aria-label={`Edit ${t.note || t.category}`}>
                        <Pencil size={14} />
                      </button>
                      <button onClick={() => remove(t.id)} className="p-1.5 text-mute hover:text-loss" aria-label={`Delete ${t.note || t.category}`}>
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <footer className="mt-16 flex flex-wrap items-center justify-between gap-3 border-t border-rule pt-4 font-mono text-[11px] text-mute">
          <span>
            saved in this browser only ·{' '}
            <button className="underline decoration-rule underline-offset-4 hover:text-ink" onClick={() => reset('sample')}>
              load sample data
            </button>{' '}
            ·{' '}
            <button className="underline decoration-rule underline-offset-4 hover:text-ink" onClick={() => reset('empty')}>
              clear all
            </button>
          </span>
          <a href="https://github.com/emmy1472/naira-expense-tracker" className="hover:text-ink">
            source on github ↗
          </a>
        </footer>
      </div>
    </div>
  )
}

function Figure({ label, value, note, tone }: { label: string; value: string; note?: string; tone: 'gain' | 'loss' | 'ink' }) {
  return (
    <div className="border-r border-rule px-0 py-5 last:border-r-0 md:px-5 md:first:pl-0 [&:nth-child(2)]:border-r-0 md:[&:nth-child(2)]:border-r even:pl-5 md:even:pl-5">
      <Label>{label}</Label>
      <div className={clsx('mt-2 font-mono text-[22px] font-medium tracking-tight tabular-nums sm:text-[26px]', tone === 'gain' && 'text-signal', tone === 'loss' && 'text-loss')}>
        {value}
      </div>
      {note && <div className="mt-0.5 text-[12px] text-mute">{note}</div>}
    </div>
  )
}
