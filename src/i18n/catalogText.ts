import type { Language } from "./translations";

const fields = ["name", "address", "description", "opening_hours", "closed_days"] as const;
type Field = typeof fields[number];
type TextFields = Partial<Record<Field, string | null>>;
export type CatalogTranslations = {
    translations?: Partial<Record<Exclude<Language, "ko">, TextFields>>;
};

// 원문은 관리자 편집, 길찾기 및 언어 전환을 위해 그대로 유지해요.
export function catalogText<T extends TextFields & CatalogTranslations>(row: T, language: Language): T {
    const translated = language === "ko" ? undefined : row.translations?.[language];
    if (!translated) return row;
    const result: TextFields = { ...row };
    for (const field of fields) {
        const value = translated[field]?.trim();
        if (row[field] && value) result[field] = value;
    }
    return result as T;
}
