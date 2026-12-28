// 로그인 콜백, API, 사용자 데이터와 배포별 번들은 캐시하지 않아요.
self.addEventListener("fetch", event => {
    const request = event.request;
    const url = new URL(request.url);
    if (request.method !== "GET" || request.mode !== "navigate" ||
        url.origin !== self.location.origin || url.pathname !== "/" || url.search) return;
    event.respondWith(fetch(request).catch(() => {
        const language = self.navigator.language.split("-")[0];
        const [message,retry] = ({
            ko: ["인터넷에 연결한 뒤 다시 시도해 주세요.", "다시 시도"],
            ja: ["インターネットに接続してから再度お試しください。", "再試行"],
        })[language] ?? ["Check your connection and try again.", "Retry"];
        return new Response(`<!doctype html><meta charset="utf-8">
            <meta name="viewport" content="width=device-width,initial-scale=1">
            <title>TripLog</title><style>body{font:16px system-ui;text-align:center;padding:25vh 24px;background:#fffcf3;color:#342c1d}a{color:#89540a}</style>
            <h1>TripLog</h1><p>${message}</p><a href="/">${retry}</a>`, {
            headers: {"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store"},
        });
    }));
});
