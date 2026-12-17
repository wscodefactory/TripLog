import { createContext, useContext } from "react";
import type { createSearchHistory } from "./searchHistory";

type Store = ReturnType<typeof createSearchHistory>;
type Value = Store["initial"] & Pick<Store, "dispatch" | "refresh">;
export const HistoryContext = createContext<Value | null>(null);

export function useSearchHistory() {
    const history = useContext(HistoryContext);
    if (!history) throw new Error("Missing search history provider");
    return history;
}
