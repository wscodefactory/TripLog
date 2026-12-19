import type { LanguagePreference } from "./languagePreference";
import { createContext, useContext } from "react";
import type { Language, translations } from "./translations";

// 각 화면에서 사용할 수 있는 값이에요.
type LanguageContextValue = {
  language: Language;
  preference: LanguagePreference;
  setLanguage: (language: LanguagePreference) => void;
  t: (key: keyof typeof translations.ko, values?: Record<string, string | number>) => string;
};

export const LanguageContext = createContext<LanguageContextValue | null>(null);

// 메뉴나 버튼 같은 컴포넌트에서 언어 설정을 꺼내 쓰는 함수예요.
export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage는 LanguageProvider 안에서 사용해야 해요.");
  }
  return context;
}
