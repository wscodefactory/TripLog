-- 광주로 등록된 맛집의 지역만 전남으로 통합합니다.
UPDATE public.restaurants
SET region = '전남'
WHERE region IN ('광주', '광주광역시')
RETURNING id, name, region;
