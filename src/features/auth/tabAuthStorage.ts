export function createTabAuthStorage(url: string, storage: Storage, namespace = "") {
    // Supabase는 storageKey를 탭 간 로그인 알림 채널 이름으로도 사용해요.
    // 복제한 탭까지 서로 간섭하지 않도록 페이지마다 채널을 분리해요.
    const channel = crypto.getRandomValues(new Uint32Array(4)).join("-");
    const project = new URL(url).hostname.split(".")[0];
    const sessionKey = `sb-${project}-auth-token${namespace}`;
    const storageKey = `${sessionKey}:${channel}`;

    // 실제 저장 시에는 기존 키와 접미사를 유지해 새로고침 후에도 세션을 복원해요.
    const localKey = (key: string) => key.replace(storageKey, sessionKey);
    return {
        storageKey,
        storage: {
            getItem: (key: string) => storage.getItem(localKey(key)),
            setItem: (key: string, value: string) => storage.setItem(localKey(key), value),
            removeItem: (key: string) => storage.removeItem(localKey(key)),
        },
    };
}
