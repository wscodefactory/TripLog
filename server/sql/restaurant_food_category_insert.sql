-- 맛집 등록 폼이 보내는 음식 종류도 INSERT 대상으로 허용해요.
-- 기존 restaurants 관리자 전용 INSERT RLS 정책이 행 등록을 제한해요.
grant insert (food_category) on table public.restaurants to authenticated;
