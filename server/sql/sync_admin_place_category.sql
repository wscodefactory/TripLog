alter table public.search_history add column admin_place_category text
    check (admin_place_category in ('attractions', 'restaurants'));
grant select (admin_place_category), insert (admin_place_category), update (admin_place_category) on public.search_history to authenticated;
notify pgrst, 'reload schema';
