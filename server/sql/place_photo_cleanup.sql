-- 장소 저장이 거절됐을 때 로그인한 사용자가 방금 올린 사진을 정리할 수 있게 해요.
begin;

drop policy if exists triplog_read_own_place_photos on storage.objects;
create policy triplog_read_own_place_photos on storage.objects
    for select to authenticated
    using (bucket_id = 'place-photos' and owner_id = (select auth.uid()::text));

drop policy if exists triplog_delete_own_place_photos on storage.objects;
create policy triplog_delete_own_place_photos on storage.objects
    for delete to authenticated
    using (bucket_id = 'place-photos' and owner_id = (select auth.uid()::text));

commit;
