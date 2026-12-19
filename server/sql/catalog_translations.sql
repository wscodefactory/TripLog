-- 서버 전용 번역 저장소. 기존 카탈로그의 열, 뷰, 사용자 권한은 변경하지 않아요.
begin;
create table public.catalog_translations (
    id bigint generated always as identity primary key,
    attraction_id bigint unique references public.attractions(id) on delete cascade,
    restaurant_id bigint unique references public.restaurants(id) on delete cascade,
    menu_id bigint unique references public.restaurant_menus(id) on delete cascade,
    source jsonb not null,
    en jsonb not null default '{}',
    ja jsonb not null default '{}',
    check (num_nonnulls(attraction_id, restaurant_id, menu_id) = 1)
);
alter table public.catalog_translations enable row level security;
revoke all on public.catalog_translations from public, anon, authenticated, service_role;
grant select, insert, update on public.catalog_translations to service_role;
notify pgrst, 'reload schema';
commit;
