import { useEffect, useState, type ReactNode } from "react";
import { useLanguage } from "../../i18n/useLanguage";
import { createSearchHistory } from "./searchHistory";
import { accountHistory } from "./accountHistory";
import { HistoryContext, useSearchHistory } from "./useSearchHistory";

export function SearchHistoryProvider({ userId, children }: { userId: string | null; children: ReactNode }) {
    const [store] = useState(() => createSearchHistory(userId ?? "guest", userId ? accountHistory(userId) : null));
    const [snapshot, setSnapshot] = useState(store.initial);
    useEffect(() => store.start(setSnapshot), [store]);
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
