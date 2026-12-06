import { Router } from "express";
import { lookupDrivingRoutes } from "../controllers/drivingController.js";

const router = Router();

router.post("/routes", lookupDrivingRoutes);

export default router;