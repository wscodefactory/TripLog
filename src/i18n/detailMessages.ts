import { detailTranslations } from "./detailTranslations";
import type { Language } from "./translations";

// 서버가 보낸 안내는 원문으로 보관하고 화면을 그릴 때 현재 언어로 표시해요.
type DetailKey = keyof typeof detailTranslations.ko;
const messageKeys = new Map<string, DetailKey>(
    (Object.keys(detailTranslations.ko) as DetailKey[]).map(key => [detailTranslations.ko[key], key])
);

export function detailMessageKey(message: string) {
    return messageKeys.get(message);
}

export function detailMessage(message: string, language: Language) {
    const key = detailMessageKey(message);
    return key ? detailTranslations[language][key] : message;
}
