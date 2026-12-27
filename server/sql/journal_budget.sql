alter table public.journal_entries add column budget bigint check (budget between 0 and 9999999999);
grant select(budget), insert(budget), update(budget) on public.journal_entries to authenticated;
notify pgrst, 'reload schema';
