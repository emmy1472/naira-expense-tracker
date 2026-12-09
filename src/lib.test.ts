import { describe, expect, it } from 'vitest'
import { byCategory, monthlySeries, toCsv, totals, type Transaction } from './lib'

const tx = (p: Partial<Transaction>): Transaction => ({
  id: Math.random().toString(),
  type: 'expense',
  amount: 0,
  category: 'Food',
  date: '2026-12-01',
  note: '',
  ...p,
})

describe('totals', () => {
  it('sums income and expenses and computes the balance', () => {
    const r = totals([tx({ type: 'income', amount: 1000 }), tx({ amount: 300 }), tx({ amount: 200 })])
    expect(r).toEqual({ income: 1000, expense: 500, balance: 500 })
  })
})

describe('byCategory', () => {
  it('groups expenses only, largest first', () => {
    const r = byCategory([
      tx({ category: 'Food', amount: 100 }),
      tx({ category: 'Rent', amount: 500 }),
      tx({ category: 'Food', amount: 150 }),
      tx({ type: 'income', category: 'Salary', amount: 9999 }),
    ])
    expect(r).toEqual([
      { name: 'Rent', value: 500 },
      { name: 'Food', value: 250 },
    ])
  })
})

describe('monthlySeries', () => {
  it('returns one entry per month, crossing the year boundary', () => {
    const r = monthlySeries([tx({ date: '2026-01-15', amount: 40 }), tx({ date: '2025-12-03', amount: 60 })], '2026-01', 3)
    expect(r.map((m) => m.expense)).toEqual([0, 60, 40])
  })
})

describe('toCsv', () => {
  it('escapes commas and quotes in notes', () => {
    const csv = toCsv([tx({ amount: 5, note: 'rice, "beans"' })])
    expect(csv.split('\n')[1]).toBe('2026-12-01,expense,Food,5,"rice, ""beans"""')
  })
})
