import { useEffect, useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { TransactionForm } from './TransactionForm'
import {
  byCategory,
  monthKey,
  monthLabel,
  monthlySeries,
  naira,
  sampleData,
  toCsv,
  totals,
  type Transaction,
  type TxType,
} from './lib'

const STORAGE_KEY = 'naira-tracker:v1'
const COLORS = ['#2563eb', '#16a34a', '#f59e0b', '#db2777', '#7c3aed', '#0891b2', '#ea580c', '#64748b', '#84cc16']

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
    .filter((t) => (t.note + ' ' + t.category).toLowerCase().includes(search.toLowerCase()))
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
    const msg = kind === 'sample' ? 'Replace all data with sample data?' : 'Delete all transactions?'
    if (confirm(msg)) setTxs(kind === 'sample' ? sampleData() : [])
  }

  const savingsRate = summary.income > 0 ? Math.round((summary.balance / summary.income) * 100) : null

  return (
    <div className="app">
      <header className="topbar">
        <div>
          <h1>₦ Expense Tracker</h1>
          <p className="muted">Know where every Naira goes.</p>
        </div>
        <select value={month} onChange={(e) => setMonth(e.target.value)} aria-label="Month" className="month-select">
          {months.map((m) => (
            <option key={m} value={m}>
              {monthLabel(m)}
            </option>
          ))}
        </select>
      </header>

      <section className="cards">
        <div className="stat">
          <span className="muted small">Income</span>
          <strong className="pos">{naira.format(summary.income)}</strong>
        </div>
        <div className="stat">
          <span className="muted small">Expenses</span>
          <strong className="neg">{naira.format(summary.expense)}</strong>
        </div>
        <div className="stat">
          <span className="muted small">Balance</span>
          <strong className={summary.balance >= 0 ? 'pos' : 'neg'}>{naira.format(summary.balance)}</strong>
        </div>
        <div className="stat">
          <span className="muted small">Savings rate</span>
          <strong>{savingsRate === null ? '—' : `${savingsRate}%`}</strong>
        </div>
      </section>

      <div className="layout">
        <aside className="panel">
          <h2>{editing ? 'Edit transaction' : 'Add transaction'}</h2>
          <TransactionForm key={editing?.id ?? 'new'} initial={editing} onSave={save} onCancel={() => setEditing(null)} />
        </aside>

        <section className="panel charts">
          <div>
            <h2>Spending by category</h2>
            {categories.length === 0 ? (
              <p className="muted empty">No expenses this month.</p>
            ) : (
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie data={categories} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={2}>
                    {categories.map((c, i) => (
                      <Cell key={c.name} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => naira.format(Number(v))} />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
          <div>
            <h2>Last 6 months</h2>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={series} margin={{ left: -10 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: 'var(--muted)' }} />
                <YAxis tickFormatter={compact} tick={{ fontSize: 12, fill: 'var(--muted)' }} />
                <Tooltip formatter={(v) => naira.format(Number(v))} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="income" name="Income" fill="#16a34a" radius={[4, 4, 0, 0]} />
                <Bar dataKey="expense" name="Expenses" fill="#dc2626" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <section className="panel">
        <div className="list-head">
          <h2>Transactions · {monthLabel(month)}</h2>
          <div className="toolbar">
            <input type="search" placeholder="Search…" value={search} onChange={(e) => setSearch(e.target.value)} />
            <div className="seg" role="group" aria-label="Filter by type">
              {(['all', 'income', 'expense'] as const).map((f) => (
                <button key={f} className={filter === f ? 'on' : ''} onClick={() => setFilter(f)}>
                  {f[0].toUpperCase() + f.slice(1)}
                </button>
              ))}
            </div>
            <button className="ghost" onClick={exportCsv} disabled={!visible.length}>
              Export CSV
            </button>
          </div>
        </div>

        {visible.length === 0 ? (
          <p className="muted empty">No transactions match. Add one above.</p>
        ) : (
          <ul className="tx-list">
            {visible.map((t) => (
              <li key={t.id}>
                <div className="tx-main">
                  <span className={`dot ${t.type}`} aria-hidden />
                  <div>
                    <div className="tx-title">{t.note || t.category}</div>
                    <div className="muted small">
                      {t.category} · {new Date(t.date + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                    </div>
                  </div>
                </div>
                <div className="tx-side">
                  <strong className={t.type === 'income' ? 'pos' : 'neg'}>
                    {t.type === 'income' ? '+' : '−'}
                    {naira.format(t.amount)}
                  </strong>
                  <button className="link" onClick={() => setEditing(t)}>
                    Edit
                  </button>
                  <button className="link danger" onClick={() => remove(t.id)}>
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <footer className="muted small">
        Data is saved in your browser only. <button className="link" onClick={() => reset('sample')}>Load sample data</button> ·{' '}
        <button className="link" onClick={() => reset('empty')}>Clear all</button>
      </footer>
    </div>
  )
}
