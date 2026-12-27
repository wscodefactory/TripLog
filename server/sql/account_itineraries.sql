alter table public.search_history add column itineraries jsonb
    check (jsonb_typeof(itineraries) = 'array' and jsonb_array_length(itineraries) <= 100 and octet_length(itineraries::text) <= 512000);
grant select (itineraries), insert (itineraries), update (itineraries) on public.search_history to authenticated;
notify pgrst, 'reload schema';
