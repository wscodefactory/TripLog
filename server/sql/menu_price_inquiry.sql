-- NULL은 가격 문의, 0원은 무료입니다. 기존 음수 금지 제약은 유지합니다.
ALTER TABLE public.restaurant_menus ALTER COLUMN price DROP NOT NULL;
NOTIFY pgrst, 'reload schema';
