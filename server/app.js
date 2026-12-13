import { createServer } from "node:http";
import { createServer as createViteServer } from "vite";
import app from "./api.js";

// 로컬 개발 환경에서만 Vite와 API가 같은 HTTP 서버를 사용해요.
const server = createServer(app);
const port = 3000;

const vite = await createViteServer({
    configLoader: "native",
    server: { middlewareMode: true, ws: { server } },
});
app.use(vite.middlewares);

server.listen(port, "localhost", () => {
    console.log(`${port}번 포트에서 TripLog 실행 중`);
});
