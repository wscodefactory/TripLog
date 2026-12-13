-- 관리자 UID를 검사하는 기존 정책만 관광지 등록에 적용합니다.
DROP POLICY IF EXISTS triplog_insert_signed_in ON public.attractions;
