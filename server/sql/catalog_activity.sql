create schema triplog_internal;
revoke all on schema triplog_internal from public,anon,authenticated;

create table public.admin_activity(
    id bigint generated always as identity primary key,
    happened_at timestamptz not null default clock_timestamp(),
    actor uuid,
    resource text not null,
    item text not null,
    label text not null,
    action text not null,
    changes jsonb not null
);
alter table public.admin_activity enable row level security;
revoke all on public.admin_activity from public,anon,authenticated;
grant select on public.admin_activity to authenticated;
create policy activity_admin on public.admin_activity for select to authenticated
    using ((select auth.uid())='610ed0c8-1f82-478f-9ac2-45c969e1ab55'::uuid);

-- Only the trigger can append. Do not copy report text or the reporter's identity.
create function triplog_internal.record_catalog_change() returns trigger
language plpgsql security definer set search_path='' as $$
declare
    a jsonb := coalesce(to_jsonb(old),'{}'::jsonb);
    b jsonb := coalesce(to_jsonb(new),'{}'::jsonb);
    diff jsonb;
    verb text := tg_op;
    row_data jsonb := case when tg_op='DELETE' then a else b end;
begin
    if tg_table_name='place_reports' then
        a:=jsonb_build_object('resolved',a->'resolved');
        b:=jsonb_build_object('resolved',b->'resolved');
        verb:='RESOLVE';
    elsif tg_op='UPDATE' and (a->>'deleted_at') is distinct from (b->>'deleted_at') then
        verb:=case when b->>'deleted_at' is null then 'RESTORE' else 'ARCHIVE' end;
    end if;
    select jsonb_object_agg(k,jsonb_build_array(a->k,b->k)) into diff
      from jsonb_object_keys(a||b) as t(k)
      where a->k is distinct from b->k and k not in ('id','created_at','updated_at');
    if diff is not null then
        insert into public.admin_activity(actor,resource,item,label,action,changes)
        values(auth.uid(),tg_table_name,row_data->>'id',
            coalesce(row_data->>'name',(row_data->>'kind')||' #'||(row_data->>'place_id'),''),verb,diff);
    end if;
    return null;
end;
$$;
revoke all on function triplog_internal.record_catalog_change() from public,anon,authenticated;
create trigger record_catalog_change after insert or update or delete on public.attractions
    for each row execute function triplog_internal.record_catalog_change();
create trigger record_catalog_change after insert or update or delete on public.restaurants
    for each row execute function triplog_internal.record_catalog_change();
create trigger record_catalog_change after insert or update or delete on public.restaurant_menus
    for each row execute function triplog_internal.record_catalog_change();
create trigger record_catalog_change after update of resolved on public.place_reports
    for each row execute function triplog_internal.record_catalog_change();
notify pgrst,'reload schema';
