-- kobo expense tracker schema. Run once in the Supabase SQL Editor.
create table if not exists public.transactions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  type       text not null check (type in ('income', 'expense')),
  amount     numeric(14, 2) not null check (amount > 0),
  category   text not null check (char_length(category) between 1 and 40),
  date       date not null,
  note       text not null default '' check (char_length(note) <= 200),
  created_at timestamptz not null default now()
);

create index if not exists transactions_user_date on public.transactions (user_id, date desc);

-- Row Level Security: every visitor only sees and changes their own transactions.
alter table public.transactions enable row level security;

drop policy if exists "Users manage their own transactions" on public.transactions;
create policy "Users manage their own transactions" on public.transactions
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
