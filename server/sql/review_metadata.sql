BEGIN;

-- 리뷰 작성 시 로그인한 사용자의 닉네임을 기록합니다.
ALTER TABLE public.attraction_reviews
    ALTER COLUMN author_nickname SET DEFAULT NULLIF(BTRIM(auth.jwt() -> 'user_metadata' ->> 'nickname'), '');
ALTER TABLE public.restaurant_reviews
    ALTER COLUMN author_nickname SET DEFAULT NULLIF(BTRIM(auth.jwt() -> 'user_metadata' ->> 'nickname'), '');

CREATE OR REPLACE FUNCTION public.set_place_review_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    NEW.updated_at := statement_timestamp();
    RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER set_place_review_updated_at
    BEFORE UPDATE OF rating, content ON public.attraction_reviews
    FOR EACH ROW EXECUTE FUNCTION public.set_place_review_updated_at();
CREATE OR REPLACE TRIGGER set_place_review_updated_at
    BEFORE UPDATE OF rating, content ON public.restaurant_reviews
    FOR EACH ROW EXECUTE FUNCTION public.set_place_review_updated_at();

COMMIT;
