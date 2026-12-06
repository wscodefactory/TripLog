import express from "express";
import { 
    getAllAttractions, 
    getAttractionById, 
    createAttraction, 
    updateAttraction,
    deleteAttraction,
} from "../controllers/attractionController.js";
import { 
    getAttractionReviews, 
    createReview,
    updateReview,
    deleteReview
} from "../controllers/reviewController.js";

import { getMyAttractionFavorites, createAttractionFavorite, removeAttractionFavorite } from "../controllers/favoriteController.js";

const router = express.Router();

// router.get("/", (req, res) => {
//     res.json([]);
// });
router.get("/", getAllAttractions);
router.get("/favorites", getMyAttractionFavorites);
router.post("/:id/favorites", createAttractionFavorite);
router.delete("/:id/favorites", removeAttractionFavorite);
router.get("/:id", getAttractionById);
router.get("/:id/reviews", getAttractionReviews);
router.post("/:id/reviews", createReview);
router.put("/:id/reviews/:reviewId", updateReview);
router.delete("/:id/reviews/:reviewId", deleteReview);
router.post("/", createAttraction);
router.put("/:id", updateAttraction);
router.delete("/:id", deleteAttraction);

export default router;