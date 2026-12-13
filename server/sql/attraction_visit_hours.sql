BEGIN;

ALTER TABLE public.attractions
    ADD COLUMN IF NOT EXISTS opening_hours text,
    ADD COLUMN IF NOT EXISTS closed_days text,
    ADD COLUMN IF NOT EXISTS source_url text,
    ADD COLUMN IF NOT EXISTS regional_rank integer;

CREATE UNIQUE INDEX IF NOT EXISTS attractions_source_url_key ON public.attractions (source_url);

CREATE OR REPLACE VIEW public.attraction_catalog AS
SELECT p.id, p.name, p.address, p.region, p.category, p.phone, p.description, p.image_url,
       p.latitude, p.longitude, p.created_at, count(r.id) AS review_count,
       avg(r.rating) AS average_rating, p.name_en, p.name_ja, p.address_en, p.address_ja,
       p.image_urls, p.opening_hours, p.closed_days
FROM public.attractions AS p
LEFT JOIN public.attraction_reviews AS r ON r.attraction_id = p.id
GROUP BY p.id;

GRANT SELECT (opening_hours, closed_days) ON public.attractions TO anon, authenticated;
GRANT INSERT (opening_hours, closed_days), UPDATE (opening_hours, closed_days)
    ON public.attractions TO authenticated;
GRANT SELECT (opening_hours, closed_days) ON public.attraction_catalog TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
COMMIT;
