import { useEffect, useState, type ReactNode } from "react";
import { useLanguage } from "../../i18n/useLanguage";
import { createSearchHistory } from "./searchHistory";
import { accountHistory } from "./accountHistory";
import { HistoryContext, useSearchHistory } from "./useSearchHistory";

type ProviderProps = { userId: string | null; isAdmin: boolean; children: ReactNode };

export function SearchHistoryProvider({ userId, isAdmin, children }: ProviderProps) {
    // 계정이 바뀔 때 로그인 콜백과 내비게이션은 유지하고 이전 계정의 상태만 분리해요.
    function initialize() {
        const store = createSearchHistory(userId ?? "guest", userId ? accountHistory(userId) : null, isAdmin);
        return { userId, isAdmin, store, snapshot: store.initial };
    }
    const [state, setState] = useState(initialize);
    if (state.userId !== userId || state.isAdmin !== isAdmin) setState(initialize());
    const { store, snapshot } = state;
    useEffect(() => store.start(next => {
        setState(current => current.store === store ? { ...current, snapshot: next } : current);
    }), [store]);
    return <HistoryContext.Provider value={{ ...snapshot, dispatch: store.dispatch, refresh: store.refresh }}>
        {children}
    </HistoryContext.Provider>;
}

export function HistoryNotice() {
    const { t } = useLanguage();
    const { status, refresh } = useSearchHistory();
    if (status !== "error") return null;
    return <p role="status" className="history-warning">
        {t("historySyncFailed")} <button type="button" onClick={refresh}>{t("retry")}</button>
    </p>;
}
