-- 계정당 한 행. NULL은 아직 사용하지 않은 목록, []는 사용자가 비운 목록이에요.
create table public.search_history (
    user_id uuid primary key references auth.users(id) on delete cascade,
    route_points jsonb,
    search_terms jsonb,
    revision uuid not null default gen_random_uuid(),
    constraint search_history_routes_valid check (
        jsonb_typeof(route_points) = 'array'
        and jsonb_array_length(route_points) <= 6
        and octet_length(route_points::text) <= 24576
        and not jsonb_path_exists(route_points, '$[*] ? (@.type() != "object" || @.isCurrentLocation == true)')
    ),
    constraint search_history_terms_valid check (
        jsonb_typeof(search_terms) = 'array'
        and jsonb_array_length(search_terms) <= 5
        and octet_length(search_terms::text) <= 8192
        and not jsonb_path_exists(search_terms, '$[*] ? (@.type() != "string")')
    )
);

alter table public.search_history enable row level security;
revoke all on public.search_history from public, anon, authenticated;
grant select, insert on public.search_history to authenticated;
grant update (route_points, search_terms, revision) on public.search_history to authenticated;

create policy search_history_read_own on public.search_history
    for select to authenticated using (user_id = (select auth.uid()));
create policy search_history_create_own on public.search_history
    for insert to authenticated with check (user_id = (select auth.uid()));
create policy search_history_update_own on public.search_history
    for update to authenticated using (user_id = (select auth.uid()))
    with check (user_id = (select auth.uid()));

-- 개별 삭제와 전체 삭제도 행 갱신으로 전파하고, 계정 삭제 시에는 위 FK가 행을 정리해요.
alter publication supabase_realtime add table public.search_history;
