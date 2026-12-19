import type { Language } from "./translations";

export type LanguagePreference = Language | "auto";

export function deviceLanguage(languages: readonly string[]): Language {
  for (const tag of languages) {
    const base = tag.toLowerCase().split(/[-_]/)[0];
    if (base === "ko" || base === "en" || base === "ja") return base;
  }
  return "en";
}

export function readPreference(storage: Pick<Storage, "getItem">): LanguagePreference {
  const saved = storage.getItem("triplog.languagePreference");
  if (saved === "auto" || saved === "ko" || saved === "en" || saved === "ja") return saved;
  // 구버전은 처음 방문해도 ko를 기록했으므로 수동 선택이 확실한 en, ja만 가져와요.
  const legacy = storage.getItem("triplog.language");
  return legacy === "en" || legacy === "ja" ? legacy : "auto";
}
