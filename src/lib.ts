export type TxType = 'income' | 'expense'

export interface Transaction {
  id: string
  type: TxType
  amount: number
  category: string
  date: string // YYYY-MM-DD
  note: string
}

export const CATEGORIES: Record<TxType, string[]> = {
  income: ['Salary', 'Freelance', 'Business', 'Gift', 'Other income'],
  expense: ['Food', 'Transport', 'Rent', 'Data & Airtime', 'Utilities', 'Shopping', 'Health', 'Entertainment', 'Other'],
}

export const naira = new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 })

export const monthKey = (date: string) => date.slice(0, 7) // YYYY-MM

export function monthLabel(key: string, style: 'long' | 'short' = 'long') {
  const [y, m] = key.split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleDateString('en-GB', { month: style, year: style === 'long' ? 'numeric' : undefined })
}

export function totals(txs: Transaction[]) {
  let income = 0
  let expense = 0
  for (const t of txs) {
    if (t.type === 'income') income += t.amount
    else expense += t.amount
  }
  return { income, expense, balance: income - expense }
}

/** Expenses grouped by category, largest first. */
export function byCategory(txs: Transaction[]) {
  const map = new Map<string, number>()
  for (const t of txs) if (t.type === 'expense') map.set(t.category, (map.get(t.category) ?? 0) + t.amount)
  return [...map.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value)
}

/** Income vs expense for the `count` months ending at `endKey` (inclusive). */
export function monthlySeries(txs: Transaction[], endKey: string, count = 6) {
  const [y, m] = endKey.split('-').map(Number)
  const keys: string[] = []
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(y, m - 1 - i, 1)
    keys.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
  }
  return keys.map((key) => ({ month: monthLabel(key, 'short'), ...totals(txs.filter((t) => monthKey(t.date) === key)) }))
}

export function toCsv(txs: Transaction[]) {
  const esc = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s)
  const rows = txs.map((t) => [t.date, t.type, t.category, String(t.amount), esc(t.note)].join(','))
  return ['date,type,category,amount,note', ...rows].join('\n')
}

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36)

/** Realistic sample data for the last three months so a first visit isn't empty. */
export function sampleData(today = new Date()): Transaction[] {
  const out: Transaction[] = []
  const add = (monthsAgo: number, day: number, type: TxType, category: string, amount: number, note: string) => {
    const d = new Date(today.getFullYear(), today.getMonth() - monthsAgo, day)
    if (d > today) return
    const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    out.push({ id: uid(), type, category, amount, date, note })
  }
  for (const m of [0, 1, 2]) {
    add(m, 1, 'income', 'Salary', 450000, 'Monthly salary')
    add(m, 2, 'expense', 'Rent', 120000, 'Rent contribution')
    add(m, 4, 'expense', 'Data & Airtime', 15000 + m * 1000, 'Monthly data bundle')
    add(m, 6, 'expense', 'Food', 38000 + m * 4500, 'Groceries')
    add(m, 9, 'expense', 'Transport', 22000 - m * 2000, 'Bolt rides')
    add(m, 12, 'expense', 'Utilities', 18000, 'Electricity token')
    add(m, 15, 'income', 'Freelance', 120000 + m * 30000, 'Website project')
    add(m, 18, 'expense', 'Food', 26500, 'Eating out')
    add(m, 21, 'expense', 'Entertainment', 12000, 'Cinema & streaming')
    add(m, 24, 'expense', 'Shopping', 45000 - m * 10000, 'Clothes')
  }
  add(1, 27, 'expense', 'Health', 17500, 'Pharmacy')
  return out.sort((a, b) => b.date.localeCompare(a.date))
}
