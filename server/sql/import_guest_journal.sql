-- 같은 계정에서 재시도하거나 두 탭이 동시에 복사해도 원본 한 건당 한 번만 등록해요.
alter table public.journal_entries add column guest_source_id varchar(128)
    check (length(trim(guest_source_id)) > 0);
create unique index journal_entries_guest_source_unique
    on public.journal_entries(user_id, guest_source_id) where guest_source_id is not null;
grant select(guest_source_id), insert(guest_source_id) on public.journal_entries to authenticated;
notify pgrst, 'reload schema';
