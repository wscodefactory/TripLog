alter table public.attraction_favorites add column folder varchar(40);
grant select(folder), update(folder) on public.attraction_favorites to authenticated;
create policy attraction_folder_owner on public.attraction_favorites for update to authenticated
using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
alter table public.restaurant_favorites add column folder varchar(40);
grant select(folder), update(folder) on public.restaurant_favorites to authenticated;
create policy restaurant_folder_owner on public.restaurant_favorites for update to authenticated
using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
notify pgrst, 'reload schema';
