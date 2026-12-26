-- NULL은 가져오기 전, 빈 배열은 사용자가 비운 상태예요.
alter table public.search_history add column course_keys text[]
    constraint search_history_course_keys_valid check (
        cardinality(course_keys) <= 2000
        and (cardinality(course_keys) = 0 or (
            array_ndims(course_keys) = 1
            and array_to_string(course_keys, ',', '!') ~ '^(attractions|restaurants)/[1-9][0-9]{0,18}(,(attractions|restaurants)/[1-9][0-9]{0,18})*$'
        ))
    );
grant select (course_keys), insert (course_keys), update (course_keys) on public.search_history to authenticated;
notify pgrst, 'reload schema';
