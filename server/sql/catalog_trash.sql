-- Keep primary keys, photos and child rows available for restoration.
alter table public.attractions add column deleted_at timestamptz;
grant update(deleted_at) on public.attractions to authenticated;
create index attractions_trash on public.attractions(deleted_at desc,id) where deleted_at is not null;
create policy visible_or_editor on public.attractions as restrictive for select to anon,authenticated
    using (deleted_at is null or (select auth.uid())='610ed0c8-1f82-478f-9ac2-45c969e1ab55'::uuid);
create policy archive_in_app on public.attractions as restrictive for delete to anon,authenticated using(false);

create or replace view public.attraction_catalog with (security_invoker=true) as
    select p.id,p.name,p.address,p.region,p.category,p.phone,p.description,p.image_url,
        p.latitude,p.longitude,p.created_at,count(r.id) as review_count,avg(r.rating) as average_rating,
        p.name_en,p.name_ja,p.address_en,p.address_ja,p.image_urls,p.opening_hours,p.closed_days
    from public.attractions p left join public.attraction_reviews r on r.attraction_id=p.id
    where p.deleted_at is null group by p.id;

create policy active_place on public.attraction_reviews as restrictive for select to anon,authenticated
    using (exists(select 1 from public.attractions p where p.id=attraction_id and p.deleted_at is null));
alter table public.restaurants add column deleted_at timestamptz;
grant update(deleted_at) on public.restaurants to authenticated;
create index restaurants_trash on public.restaurants(deleted_at desc,id) where deleted_at is not null;
create policy visible_or_editor on public.restaurants as restrictive for select to anon,authenticated
    using (deleted_at is null or (select auth.uid())='610ed0c8-1f82-478f-9ac2-45c969e1ab55'::uuid);
create policy archive_in_app on public.restaurants as restrictive for delete to anon,authenticated using(false);

create or replace view public.restaurant_catalog with (security_invoker=true) as
    select p.id,p.name,p.address,p.region,p.food_category,p.phone,p.description,p.image_url,
        p.latitude,p.longitude,p.created_at,count(r.id) as review_count,avg(r.rating) as average_rating,
        p.name_en,p.name_ja,p.address_en,p.address_ja,p.image_urls,p.business_hours
    from public.restaurants p left join public.restaurant_reviews r on r.restaurant_id=p.id
    where p.deleted_at is null group by p.id;

create policy active_place on public.restaurant_reviews as restrictive for select to anon,authenticated
    using (exists(select 1 from public.restaurants p where p.id=restaurant_id and p.deleted_at is null));
create policy active_place on public.restaurant_menus as restrictive for select to anon,authenticated
    using (exists(select 1 from public.restaurants p where p.id=restaurant_id and p.deleted_at is null));
notify pgrst,'reload schema';
