import { createServer } from "node:http";
import express from "express";
import { createServer as createViteServer } from "vite";
import homeRoutes from "./routes/homeRoutes.js";
import attractionRoutes from "./routes/attractionRoutes.js";
import restaurantRoutes from "./routes/restaurantRoutes.js";
import walkingRoutes from "./routes/walkingRoutes.js";
import transitRoutes from "./routes/transitRoutes.js";
import drivingRoutes from "./routes/drivingRoutes.js";
import journalRoutes from "./routes/journalRoutes.js";
import translateRoutes from "./routes/translateRoute.js";
import authRoutes from "./routes/authRoutes.js";

const app = express();
const server = createServer(app);
const port = 3000;

// API 요청은 Express 라우터가 먼저 처리
app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/health", homeRoutes);
app.use("/api/places", attractionRoutes);
app.use("/api/restaurants", restaurantRoutes);
app.use("/api/journal", journalRoutes);
app.use("/api/walking", walkingRoutes);
app.use("/api/transit", transitRoutes);
app.use("/api/driving", drivingRoutes);
app.use("/api/translate", translateRoutes);
app.use("/api", (req, res) => {
    res.status(404).json({ message: "API 경로를 찾을 수 없어요." });
});

// React 화면과 자동 새로고침도 같은 HTTP 서버를 사용.
const vite = await createViteServer({
    // 개발 서버를 감시할 때 임시 설정 파일이 재시작을 반복하지 않도록 직접 읽어요.
    configLoader: "native",
    server: { middlewareMode: true, ws: { server } },
});
app.use(vite.middlewares);

server.listen(port, "localhost", () => {
    console.log(`${port}번 포트에서 TripLog 실행 중`);
});
