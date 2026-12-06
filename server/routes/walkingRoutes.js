import { Router } from "express";
import { lookupWalkways } from "../controllers/walkingController.js";

const router = Router();

router.post("/walkways", lookupWalkways);

export default router;