create table public.place_reports (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
    kind text not null check(kind in ('attractions','restaurants')),
    place_id bigint not null check(place_id > 0),
    message varchar(500) not null check(length(trim(message)) > 0),
    created_at timestamptz not null default now(),
    resolved boolean not null default false
);
alter table public.place_reports enable row level security;
revoke all on public.place_reports from anon, authenticated, public;
grant insert(kind,place_id,message),select(id,kind,place_id,message,created_at,resolved),update(resolved)
    on public.place_reports to authenticated;
create unique index one_pending_report_per_place on public.place_reports(user_id,kind,place_id) where not resolved;
create policy report_own on public.place_reports for insert to authenticated with check(
    user_id=(select auth.uid()) and
    ((kind='attractions' and exists(select 1 from public.attractions a where a.id=place_id))
    or (kind='restaurants' and exists(select 1 from public.restaurants r where r.id=place_id)))
);
-- Same editor as the existing catalog policies.
create policy report_admin_read on public.place_reports for select to authenticated
    using ((select auth.uid())='610ed0c8-1f82-478f-9ac2-45c969e1ab55'::uuid);
create policy report_admin_resolve on public.place_reports for update to authenticated
    using ((select auth.uid())='610ed0c8-1f82-478f-9ac2-45c969e1ab55'::uuid)
    with check ((select auth.uid())='610ed0c8-1f82-478f-9ac2-45c969e1ab55'::uuid and resolved);
notify pgrst, 'reload schema';
