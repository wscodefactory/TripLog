alter table public.journal_entries add column photos text[] not null default '{}'
    check (cardinality(photos) <= 3 and octet_length(array_to_string(photos,'')) <= 960000);
grant select(photos), insert(photos), update(photos) on public.journal_entries to authenticated;
notify pgrst, 'reload schema';
