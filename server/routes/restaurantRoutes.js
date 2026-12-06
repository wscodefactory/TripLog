import express from "express";
import { 
    getAllRestaurants, 
    createRestaurant,
    updateRestaurant,
    deleteRestaurant,
    getRestaurantMenu,
    // createRestaurantMenu,
    saveRestaurantMenu,
    deleteRestaurantMenu,

} from "../controllers/restaurantController.js";
import { 
    getMyRestaurantFavorites,
    createRestaurantFavorite,
    removeRestaurantFavorite
} from "../controllers/favoriteController.js";
import { 
    getRestaurantReviews,
    createRestaurantReview,
    updateRestaurantReview,
    deleteRestaurantReview
} from "../controllers/reviewController.js";


const router = express.Router();

router.get("/", getAllRestaurants);
router.get("/favorites", getMyRestaurantFavorites);
router.post("/:id/favorites", createRestaurantFavorite);
router.delete("/:id/favorites", removeRestaurantFavorite);
router.post("/", createRestaurant);
router.put("/:id", updateRestaurant);
router.delete("/:id", deleteRestaurant);
router.get("/:id/menu", getRestaurantMenu);
router.get("/:id/reviews", getRestaurantReviews);
router.post("/:id/reviews", createRestaurantReview);
router.put("/:id/reviews/:reviewId", updateRestaurantReview);
router.delete("/:id/reviews/:reviewId", deleteRestaurantReview);
// router.post("/:id/menu", createRestaurantMenu);
router.post("/:id/menu", saveRestaurantMenu);
router.put("/:id/menu/:menuId", saveRestaurantMenu);
router.delete("/:id/menu/:menuId", deleteRestaurantMenu);

export default router;