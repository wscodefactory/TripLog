alter table public.search_history add column theme text
    check (theme in ('light', 'dark'));
grant select (theme), insert (theme), update (theme) on public.search_history to authenticated;
notify pgrst, 'reload schema';
