alter table public.search_history add column language_preference text
    check (language_preference in ('auto', 'ko', 'en', 'ja'));
grant select (language_preference), insert (language_preference), update (language_preference) on public.search_history to authenticated;
notify pgrst, 'reload schema';
