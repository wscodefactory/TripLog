import express from "express";

const router = express.Router();

router.get("/", (req, res) => {
    res.send("TripLog 서버 실행중");
});

export default router;