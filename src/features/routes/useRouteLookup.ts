import { useEffect, useEffectEvent, useRef, useState } from "react";

export function useRouteLookup(lookup: () => Promise<void>) {
    const [error, setError] = useState<string | null>(null);
    const [attempt, setAttempt] = useState(0);
    const lastAttempt = useRef(-1);

    const load = useEffectEvent(async () => {
        try {
            await lookup();
        } catch (cause) {
            setError(cause instanceof Error ? cause.message : "서버에 연결하지 못했어요.");
        }
    });

    useEffect(() => {
        // 다른 수단을 보고 돌아왔을 때 진행 중이거나 끝난 요청을 반복하지 않아요.
        if (lastAttempt.current === attempt) return;
        lastAttempt.current = attempt;
        void load();
    }, [attempt]);

    function retry() {
        setError(null);
        setAttempt(previous => previous + 1);
    }

    return { error, retry };
}
