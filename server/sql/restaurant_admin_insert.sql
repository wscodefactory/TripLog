-- 기존 관리자 UID 조건을 그대로 사용해 맛집 등록 정책을 하나로 통합합니다.
BEGIN;

DO $migration$
DECLARE
    admin_check text;
BEGIN
    SELECT with_check INTO STRICT admin_check
    FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'restaurants'
      AND policyname = 'triplog_insert_admin_only' AND cmd = 'INSERT';

    EXECUTE 'DROP POLICY triplog_insert_admin_only ON public.restaurants';
    EXECUTE format(
        'CREATE POLICY triplog_insert_admin_only ON public.restaurants
         FOR INSERT TO authenticated WITH CHECK (%s)', admin_check
    );
END
$migration$;

DROP POLICY IF EXISTS triplog_insert_signed_in ON public.restaurants;
GRANT INSERT (image_urls, business_hours) ON public.restaurants TO authenticated;

COMMIT;
