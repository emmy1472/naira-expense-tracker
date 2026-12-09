import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { sampleData, type Transaction } from './lib'

/** Where transactions live. The UI only talks to this interface. */
export interface TxStore {
  kind: 'cloud' | 'local'
  list(): Promise<Transaction[]>
  save(tx: Transaction): Promise<void>
  remove(id: string): Promise<void>
  replaceAll(txs: Transaction[]): Promise<void>
}

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
const COLUMNS = 'id,type,amount,category,date,note'

/** Supabase-backed store. Each visitor gets a silent anonymous account; RLS keeps their rows private. */
async function cloudStore(db: SupabaseClient): Promise<TxStore> {
  const { data } = await db.auth.getSession()
  if (!data.session) {
    const { error } = await db.auth.signInAnonymously()
    if (error) throw error
  }
  const fromRow = (r: Transaction) => ({ ...r, amount: Number(r.amount) })
  const store: TxStore = {
    kind: 'cloud',
    async list() {
      const { data, error } = await db.from('transactions').select(COLUMNS).order('date', { ascending: false })
      if (error) throw error
      return (data as Transaction[]).map(fromRow)
    },
    async save(tx) {
      const { error } = await db.from('transactions').upsert(tx)
      if (error) throw error
    },
    async remove(id) {
      const { error } = await db.from('transactions').delete().eq('id', id)
      if (error) throw error
    },
    async replaceAll(txs) {
      // RLS limits this delete to the visitor's own rows.
      const { error } = await db.from('transactions').delete().not('id', 'is', null)
      if (error) throw error
      if (txs.length) {
        const { error: insertError } = await db.from('transactions').insert(txs)
        if (insertError) throw insertError
      }
    },
  }
  return store
}

const LOCAL_KEY = 'naira-tracker:v1'

/** Browser-only fallback when no Supabase keys are configured. */
function localStore(): TxStore {
  const read = (): Transaction[] => {
    try {
      return JSON.parse(localStorage.getItem(LOCAL_KEY) ?? '[]') as Transaction[]
    } catch {
      return []
    }
  }
  const write = (txs: Transaction[]) => localStorage.setItem(LOCAL_KEY, JSON.stringify(txs))
  return {
    kind: 'local',
    async list() {
      return read()
    },
    async save(tx) {
      const all = read()
      write(all.some((t) => t.id === tx.id) ? all.map((t) => (t.id === tx.id ? tx : t)) : [tx, ...all])
    },
    async remove(id) {
      write(read().filter((t) => t.id !== id))
    },
    async replaceAll(txs) {
      write(txs)
    },
  }
}

const FIRST_VISIT = 'kobo:seeded'

/** Opens the store and returns its transactions, seeding sample data on a visitor's first visit. */
export async function openStore(): Promise<{ store: TxStore; txs: Transaction[] }> {
  const store = url && key ? await cloudStore(createClient(url, key)) : localStore()
  let txs = await store.list()
  if (txs.length === 0 && !localStorage.getItem(FIRST_VISIT)) {
    txs = sampleData()
    await store.replaceAll(txs)
  }
  localStorage.setItem(FIRST_VISIT, '1')
  return { store, txs }
}
