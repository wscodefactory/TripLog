create table public.journal_drafts (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id uuid not null,
  body jsonb not null check(jsonb_typeof(body)='object' and octet_length(body::text) <= 3000000),
  changed_at timestamptz not null default now(),
  primary key(user_id, id)
);
alter table public.journal_drafts enable row level security;
revoke all on public.journal_drafts from public, anon, authenticated;
grant select, insert, update, delete on public.journal_drafts to authenticated;
create policy own_drafts on public.journal_drafts for all to authenticated
  using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
notify pgrst, 'reload schema';
