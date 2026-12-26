alter table public.journal_entries add column costs integer[] not null default '{0,0,0,0}'
    check (cardinality(costs)=4 and array_ndims(costs)=1 and 0 <= all(costs) and 999999999 >= all(costs));
grant select(costs), insert(costs), update(costs) on public.journal_entries to authenticated;
notify pgrst, 'reload schema';
