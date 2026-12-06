import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { translations, type Language } from "./translations";

// 각 화면에서 사용할 수 있는 값이에요.
type LanguageContextValue = {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: keyof typeof translations.ko, values?: Record<string, string | number>) => string;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);
const storageKey = "triplog.language";

// 앱을 열면 이전에 선택한 언어를 읽어요. 처음 방문하면 한국어로 시작해요.
function getSavedLanguage(): Language {
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved === "en" || saved === "ja") return saved;
  } catch {
    // 브라우저 저장소를 사용할 수 없어도 앱을 열 수 있어요.
  }
  return "ko";
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(getSavedLanguage);

  useEffect(() => {
    // 화면 낭독기와 브라우저에도 현재 페이지의 언어를 알려줘요.
    document.documentElement.lang = language;
    document.title = translations[language].siteTitle;

    try {
      localStorage.setItem(storageKey, language);
    } catch {
      // 저장이 제한된 브라우저에서도 현재 화면의 언어는 바뀌어요.
    }
  }, [language]);

  // 예를 들어 일본어를 선택하면 t("myAccount")는 "マイアカウント"예요.
  function t(key: keyof typeof translations.ko, values?: Record<string, string | number>) {
    const text = translations[language][key];
    if (!values) return text;
    return text.replace(/\{(\w+)\}/g, (placeholder, name: string) =>
      Object.hasOwn(values, name) ? String(values[name]) : placeholder
    );
  }

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

// 메뉴나 버튼 같은 컴포넌트에서 언어 설정을 꺼내 쓰는 함수예요.
export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage는 LanguageProvider 안에서 사용해야 해요.");
  }
  return context;
}
