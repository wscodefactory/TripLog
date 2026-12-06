import { Router } from "express";
import { lookupTransitRoutes } from "../controllers/transitController.js";

const router = Router();

router.post("/routes", lookupTransitRoutes);

export default router;