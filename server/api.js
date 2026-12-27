import {supabase} from "./config/dbConnect.js";
import {requireAdmin,popularity} from "./controllers/adminController.js";
import express from "express";
import homeRoutes from "./routes/homeRoutes.js";
import { searchRoutePoints } from "./controllers/routePointController.js";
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

// 장거리 도보의 GPS 좌표는 일반 메모보다 길 수 있어요.
app.use("/api/journal", express.json({ limit: "2mb" }));
app.use(express.json());
app.use("/api/auth", authRoutes);
const adminOnly=requireAdmin(supabase.auth,process.env.VITE_ADMIN_USER_ID);
app.use("/api/admin",adminOnly);
app.delete(["/api/places/:id","/api/restaurants/:id"],adminOnly);
app.get("/api/admin/popularity",popularity);
app.use("/api/health", homeRoutes);
app.get("/api/route-points", searchRoutePoints);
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
