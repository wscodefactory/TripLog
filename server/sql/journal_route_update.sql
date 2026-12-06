-- 기존 여행 기록의 방문 순서와 장소 메모도 수정할 수 있도록 허용해요.
GRANT UPDATE (walk_points) ON TABLE public.journal_entries TO authenticated;
