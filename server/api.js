import express from "express";
import homeRoutes from "./routes/homeRoutes.js";
import attractionRoutes from "./routes/attractionRoutes.js";
import restaurantRoutes from "./routes/restaurantRoutes.js";
import walkingRoutes from "./routes/walkingRoutes.js";
import transitRoutes from "./routes/transitRoutes.js";
import drivingRoutes from "./routes/drivingRoutes.js";
import journalRoutes from "./routes/journalRoutes.js";
import translateRoutes from "./routes/translateRoute.js";
import authRoutes from "./routes/authRoutes.js";

// 로컬 서버와 Vercel 함수에서 같은 API 라우터를 사용해요.
const app = express();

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

export default app;
