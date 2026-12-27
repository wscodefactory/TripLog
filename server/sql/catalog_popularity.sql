-- Account snapshots, not raw event counts. The API returns aggregate rows only.
create view public.catalog_popularity with (security_invoker=true) as
with catalog as (
  select 'attractions/'||id as key, name from public.attraction_catalog
  union all select 'restaurants/'||id,name from public.restaurant_catalog
), recent as (
  select p.key,count(distinct h.user_id) as n from public.search_history h
  cross join lateral unnest(h.recent_places) p(key)
  group by p.key
), saves as (
  select 'attractions/'||attraction_id as key,count(distinct user_id) as n
    from public.attraction_favorites group by attraction_id
  union all select 'restaurants/'||restaurant_id,count(distinct user_id)
    from public.restaurant_favorites group by restaurant_id
), terms as (
  select lower(regexp_replace(trim(t.q),'[[:space:]]+',' ','g')) as label,count(distinct h.user_id) as n
  from public.search_history h cross join lateral jsonb_array_elements_text(h.search_terms) t(q)
  where char_length(trim(t.q)) between 1 and 50 and t.q !~ '[@:/]|[0-9]{4}'
  group by 1 having count(distinct h.user_id)>=3
)
(select 'views' as metric,c.key,c.name as label,r.n from recent r join catalog c using(key) order by n desc,key limit 10)
union all
(select 'favorites',c.key,c.name,s.n from saves s join catalog c using(key) order by n desc,key limit 10)
union all
(select 'terms',null,label,n from terms order by n desc,label limit 10);
revoke all on public.catalog_popularity from public,anon,authenticated;
grant select on public.catalog_popularity to service_role;
notify pgrst,'reload schema';
