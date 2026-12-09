import { useEffect, useMemo, useState } from 'react'
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ArrowDownRight, ArrowUpRight, Download, Pencil, PiggyBank, Scale, Search, Trash2 } from 'lucide-react'
import clsx from 'clsx'
import { TransactionForm } from './TransactionForm'
import { byCategory, monthKey, monthLabel, monthlySeries, naira, sampleData, toCsv, totals, type Transaction, type TxType } from './lib'
import { CATEGORY_ICONS, FILLS } from './icons'
import { Button, Tag } from './ui'
import { openStore, type TxStore } from './store'

const thisMonth = () => new Date().toISOString().slice(0, 7)
const compact = (n: number) => '₦' + new Intl.NumberFormat('en', { notation: 'compact' }).format(n)

export default function App() {
  const [txs, setTxs] = useState<Transaction[]>([])
  const [store, setStore] = useState<TxStore | null>(null)
  const [status, setStatus] = useState<'loading' | 'saved' | 'saving' | 'error'>('loading')
  const [month, setMonth] = useState(thisMonth)
  const [filter, setFilter] = useState<'all' | TxType>('all')
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState<Transaction | null>(null)

  useEffect(() => {
    openStore()
      .then(({ store, txs }) => {
        setStore(store)
        setTxs(txs)
        setStatus('saved')
      })
      .catch(() => setStatus('error'))
  }, [])

  /** Update the screen at once, then persist; on failure, reload what the database really has. */
  async function sync(job: (s: TxStore) => Promise<void>) {
    if (!store) return
    setStatus('saving')
    try {
      await job(store)
      setStatus('saved')
    } catch {
      setStatus('error')
      store.list().then(setTxs).catch(() => {})
    }
  }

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
    sync((s) => s.save(t))
  }

  function remove(id: string) {
    if (!confirm('Delete this transaction?')) return
    setTxs((prev) => prev.filter((t) => t.id !== id))
    sync((s) => s.remove(id))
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
    if (!confirm(kind === 'sample' ? 'Replace all data with sample data?' : 'Delete all transactions?')) return
    const next = kind === 'sample' ? sampleData() : []
    setTxs(next)
    sync((s) => s.replaceAll(next))
  }

  const savingsRate = summary.income > 0 ? Math.round((summary.balance / summary.income) * 100) : null
  const total = summary.expense || 1

  return (
    <div className="dots min-h-screen">
      <div className="mx-auto max-w-[1180px] px-4 pb-16 sm:px-6">
        {/* Top bar */}
        <header className="flex flex-wrap items-center justify-between gap-4 py-6">
          <div className="flex items-center gap-3">
            <div className="box grid h-12 w-12 -rotate-6 place-items-center rounded-xl bg-lime text-[26px] font-bold text-[#111]">₦</div>
            <div>
              <h1 className="text-[30px] leading-none font-bold tracking-tight">kobo</h1>
              <p className="text-[13px] font-medium text-dim">every naira, accounted for</p>
              <SyncBadge status={status} cloud={store?.kind === 'cloud'} />
            </div>
          </div>
          <select
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            aria-label="Month"
            className="box h-11 rounded-lg px-3 text-[15px] font-bold outline-none"
          >
            {months.map((m) => (
              <option key={m} value={m}>
                {monthLabel(m)}
              </option>
            ))}
          </select>
        </header>

        {/* Stat stickers */}
        <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Stat tone="bg-lime" icon={<ArrowDownRight size={18} />} label="Money in" value={naira.format(summary.income)} />
          <Stat tone="bg-pink" icon={<ArrowUpRight size={18} />} label="Money out" value={naira.format(summary.expense)} />
          <Stat tone="bg-sun" icon={<Scale size={18} />} label="Left over" value={naira.format(summary.balance)} />
          <Stat
            tone="bg-sky"
            icon={<PiggyBank size={18} />}
            label="Saved"
            value={savingsRate === null ? '—' : `${savingsRate}%`}
            note={savingsRate !== null && savingsRate >= 20 ? 'nice work' : 'of income'}
          />
        </section>

        <div className="mt-8 grid gap-6 lg:grid-cols-[340px_1fr]">
          {/* Form */}
          <section className="box rounded-2xl p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-[20px] font-bold">{editing ? 'Edit entry' : 'Add an entry'}</h2>
              {editing && <Tag tone="violet">editing</Tag>}
            </div>
            <TransactionForm key={editing?.id ?? 'new'} initial={editing} onSave={save} onCancel={() => setEditing(null)} />
          </section>

          <div className="grid gap-6 md:grid-cols-2">
            {/* Categories */}
            <section className="box rounded-2xl p-5">
              <h2 className="mb-4 text-[20px] font-bold">Where it went</h2>
              {categories.length === 0 ? (
                <p className="py-10 text-center font-medium text-dim">No spending this month.</p>
              ) : (
                <ul className="space-y-3">
                  {categories.map((c, i) => {
                    const Icon = CATEGORY_ICONS[c.name] ?? CATEGORY_ICONS.Other
                    const pct = Math.round((c.value / total) * 100)
                    return (
                      <li key={c.name}>
                        <div className="mb-1 flex items-center justify-between gap-2 text-[14px] font-medium">
                          <span className="flex items-center gap-2">
                            <Icon size={16} strokeWidth={2.25} /> {c.name}
                          </span>
                          <span className="font-mono text-[13px]">{naira.format(c.value)}</span>
                        </div>
                        <div className="h-5 overflow-hidden rounded-md border-2 border-line bg-card">
                          <div className={clsx('flex h-full items-center border-r-2 border-line px-1.5 font-mono text-[10.5px] font-bold text-[#111]', FILLS[i % FILLS.length])} style={{ width: `${Math.max(pct, 8)}%` }}>
                            {pct}%
                          </div>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </section>

            {/* Trend */}
            <section className="box rounded-2xl p-5">
              <div className="mb-4 flex items-center justify-between gap-2">
                <h2 className="text-[20px] font-bold">Last 6 months</h2>
                <div className="flex gap-1.5">
                  <Tag tone="lime">in</Tag>
                  <Tag tone="pink">out</Tag>
                </div>
              </div>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={series} margin={{ left: -14, right: 0, top: 6 }} barGap={3}>
                  <XAxis dataKey="month" tickLine={false} axisLine={{ stroke: 'var(--color-line)', strokeWidth: 2 }} tick={{ fontSize: 12, fill: 'var(--color-text)', fontWeight: 700 }} />
                  <YAxis tickFormatter={compact} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'var(--color-dim)', fontFamily: 'var(--font-mono)' }} />
                  <Tooltip
                    cursor={{ fill: 'color-mix(in srgb, var(--color-line) 8%, transparent)' }}
                    formatter={(v) => naira.format(Number(v))}
                    contentStyle={{ background: 'var(--color-card)', border: '2.5px solid var(--color-line)', borderRadius: 8, boxShadow: '3px 3px 0 var(--color-line)', fontWeight: 700 }}
                  />
                  <Bar dataKey="income" name="In" fill="var(--color-lime)" stroke="var(--color-line)" strokeWidth={2} radius={[4, 4, 0, 0]} maxBarSize={22} />
                  <Bar dataKey="expense" name="Out" fill="var(--color-pink)" stroke="var(--color-line)" strokeWidth={2} radius={[4, 4, 0, 0]} maxBarSize={22} />
                </BarChart>
              </ResponsiveContainer>
            </section>
          </div>
        </div>

        {/* Transactions */}
        <section className="box mt-6 rounded-2xl p-5">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <h2 className="mr-auto text-[20px] font-bold">
              Transactions <span className="font-mono text-[14px] text-dim">({visible.length})</span>
            </h2>
            <label className="flex h-10 w-full items-center gap-2 rounded-lg border-[2.5px] border-line bg-card px-3 sm:w-56">
              <Search size={16} aria-hidden />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search…" aria-label="Search" className="w-full bg-transparent text-[14px] font-medium outline-none placeholder:text-dim" />
            </label>
            <div className="flex gap-1.5" role="group" aria-label="Filter by type">
              {(['all', 'income', 'expense'] as const).map((f) => (
                <Button key={f} tone={filter === f ? 'ink' : 'plain'} className="h-10 px-3 text-[13px] capitalize" onClick={() => setFilter(f)}>
                  {f}
                </Button>
              ))}
            </div>
            <Button tone="sun" onClick={exportCsv} disabled={!visible.length}>
              <Download size={16} /> CSV
            </Button>
          </div>

          {visible.length === 0 ? (
            <p className="rounded-xl border-2 border-dashed border-line py-10 text-center font-medium text-dim">Nothing matches. Add an entry above!</p>
          ) : (
            <ul className="space-y-2.5">
              {visible.map((t) => {
                const Icon = CATEGORY_ICONS[t.category] ?? CATEGORY_ICONS.Other
                return (
                  <li key={t.id} className="flex items-center gap-3 rounded-xl border-[2.5px] border-line bg-card p-2.5 pr-3">
                    <span className={clsx('grid h-10 w-10 flex-none place-items-center rounded-lg border-2 border-line text-[#111]', t.type === 'income' ? 'bg-lime' : 'bg-pink')}>
                      <Icon size={18} strokeWidth={2.25} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[15px] font-bold">{t.note || t.category}</div>
                      <div className="text-[12.5px] font-medium text-dim">
                        {t.category} · {new Date(t.date + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                      </div>
                    </div>
                    <div className={clsx('font-mono text-[15px] font-bold whitespace-nowrap', t.type === 'income' ? 'text-text' : 'text-text')}>
                      {t.type === 'income' ? '+' : '−'}
                      {naira.format(t.amount)}
                    </div>
                    <div className="flex gap-1">
                      <button onClick={() => setEditing(t)} aria-label={`Edit ${t.note || t.category}`} className="press grid h-8 w-8 place-items-center rounded-md border-2 border-line bg-card">
                        <Pencil size={14} />
                      </button>
                      <button onClick={() => remove(t.id)} aria-label={`Delete ${t.note || t.category}`} className="press grid h-8 w-8 place-items-center rounded-md border-2 border-line bg-red text-[#111]">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        <footer className="mt-10 flex flex-wrap items-center justify-between gap-3 text-[13px] font-medium text-dim">
          <span>
            {store?.kind === 'cloud' ? 'Synced to Supabase' : 'Saved in your browser'} ·{' '}
            <button className="font-bold text-text underline decoration-2 underline-offset-4" onClick={() => reset('sample')}>
              load sample data
            </button>{' '}
            ·{' '}
            <button className="font-bold text-text underline decoration-2 underline-offset-4" onClick={() => reset('empty')}>
              clear all
            </button>
          </span>
          <a href="https://github.com/emmy1472/naira-expense-tracker" className="font-bold text-text underline decoration-2 underline-offset-4">
            Source on GitHub
          </a>
        </footer>
      </div>
    </div>
  )
}

function Stat({ tone, icon, label, value, note }: { tone: string; icon: React.ReactNode; label: string; value: string; note?: string }) {
  return (
    <div className={clsx('box rounded-2xl p-4 text-[#111]', tone)}>
      <div className="flex items-center justify-between">
        <span className="text-[13px] font-bold tracking-wide uppercase">{label}</span>
        <span className="grid h-8 w-8 place-items-center rounded-full border-2 border-[#111] bg-white">{icon}</span>
      </div>
      <div className="mt-3 font-mono text-[22px] font-bold tracking-tight sm:text-[26px]">{value}</div>
      {note && <div className="text-[12.5px] font-medium">{note}</div>}
    </div>
  )
}

function SyncBadge({ status, cloud }: { status: 'loading' | 'saved' | 'saving' | 'error'; cloud: boolean }) {
  const text = {
    loading: 'loading…',
    saving: 'saving…',
    saved: cloud ? 'saved to cloud' : 'saved on this device',
    error: "couldn't reach the database",
  }[status]
  return (
    <span className={clsx('mt-1 inline-block rounded-md border-2 border-line px-1.5 text-[11px] font-bold', status === 'error' ? 'bg-red text-[#111]' : 'bg-card')}>
      {text}
    </span>
  )
}
