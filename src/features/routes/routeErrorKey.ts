import { routeTranslations, type RouteTextKey } from "../../i18n/routeTranslations";

// API 오류는 그대로 보관하고, 화면에 표시할 때 현재 언어의 문구를 선택해요.
const serverErrors = ["walkProviderError", "chooseEndpoints", "invalidLatitude", "invalidLongitude", "chooseDrivePriority"] as const;

export function routeErrorKey(message: string, fallback: RouteTextKey): RouteTextKey {
    return serverErrors.find(key => routeTranslations.ko[key] === message) ?? fallback;
}
