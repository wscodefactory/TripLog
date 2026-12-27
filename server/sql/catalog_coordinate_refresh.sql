-- 주소만 바뀌면 이전 주소의 핀 대신 새 주소 검색을 사용합니다.
create or replace function triplog_internal.clear_stale_coordinates()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
    if new.address is distinct from old.address
       and new.latitude is not distinct from old.latitude
       and new.longitude is not distinct from old.longitude then
        new.latitude := null;
        new.longitude := null;
    end if;
    return new;
end;
$$;
revoke all on function triplog_internal.clear_stale_coordinates() from public, anon, authenticated;

create or replace trigger clear_stale_coordinates before update of address on public.attractions
for each row execute function triplog_internal.clear_stale_coordinates();
create or replace trigger clear_stale_coordinates before update of address on public.restaurants
for each row execute function triplog_internal.clear_stale_coordinates();
