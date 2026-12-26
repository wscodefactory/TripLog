-- NULL은 가져오기 전, 빈 배열은 사용자가 비운 상태예요.
alter table public.search_history add column recent_places text[]
    constraint search_history_recent_places_valid check (
        cardinality(recent_places) <= 8
        and (cardinality(recent_places) = 0 or (
            array_ndims(recent_places) = 1
            and array_to_string(recent_places, ',', '!') ~ '^(attractions|restaurants)/[1-9][0-9]{0,18}(,(attractions|restaurants)/[1-9][0-9]{0,18})*$'
        ))
    );
grant select (recent_places), insert (recent_places), update (recent_places) on public.search_history to authenticated;
notify pgrst, 'reload schema';
