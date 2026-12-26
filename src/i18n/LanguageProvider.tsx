import { HistoryContext } from "../features/history/useSearchHistory";
import { useContext, useEffect, useState, type ReactNode } from "react";
import { translations } from "./translations";
import { LanguageContext } from "./useLanguage";
import { deviceLanguage, readPreference, type LanguagePreference } from "./languagePreference";

function currentDeviceLanguage() {
  return deviceLanguage(navigator.languages?.length ? navigator.languages : [navigator.language]);
}

function initialPreference(): LanguagePreference {
  try {
    return readPreference(localStorage);
  } catch {
    return "auto";
  }
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const history = useContext(HistoryContext);
  const [fallback] = useState(initialPreference);
  const preference = history ? history.language_preference ?? "auto" : fallback;
  const [device, setDevice] = useState(currentDeviceLanguage);
  const language = preference === "auto" ? device : preference;

  useEffect(() => {
    const refresh = () => setDevice(currentDeviceLanguage());
    window.addEventListener("languagechange", refresh);
    window.addEventListener("pageshow", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.removeEventListener("languagechange", refresh);
      window.removeEventListener("pageshow", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  function setLanguage(value: LanguagePreference) {
    if (value === "auto") setDevice(currentDeviceLanguage());
    history?.dispatch({type: "setLanguage", preference: value});
  }

  useEffect(() => {
    // 화면 낭독기와 브라우저에도 현재 페이지의 언어를 알려줘요.
    document.documentElement.lang = language;
    document.title = translations[language].siteTitle;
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
    <LanguageContext.Provider value={{ language, preference, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}
