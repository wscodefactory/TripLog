import { getBearerToken, isValidId } from "../utils/requestParams.js";
import { supabase } from "../config/dbConnect.js";
import { 
    findMyAttractionFavorites, 
    findMyRestaurantFavorites,
    insertAttractionFavorite, 
    insertRestaurantFavorite,
    deleteAttractionFavorite,
    deleteRestaurantFavorite
} from "../models/favoriteModel.js";

// export async function getMyAttractionFavorites(req, res) {
export async function getMyFavorites(req, res, findFavorites) {
    const token = getBearerToken(req);

    if (!token) {
        return res.status(401).json({
            message: "즐겨찾기를 보려면 로그인해 주세요.",
        });
    }

    try {
        const { data, error } = await supabase.auth.getUser(token);

        if (error) {
            if ([400, 401, 403].includes(error.status)) {
                return res.status(401).json({ message: "다시 로그인해 주세요." });
            }
            throw error;
        }

        if (!data.user) {
            return res.status(401).json({ message: "다시 로그인해 주세요." });
        }

        // const favorites = await findMyAttractionFavorites(token);
        const favorites = await findFavorites(token);
        res.set("Cache-Control", "private, no-store");
        return res.json(favorites);
    } catch (error) {
        console.error("즐겨찾기 조회 실패:", error.message);
        return res.status(500).json({
            message: "즐겨찾기를 불러오지 못했어요.",
        });
    }
}

export function getMyAttractionFavorites(req, res) {
    return getMyFavorites(req, res, findMyAttractionFavorites);
}

export function getMyRestaurantFavorites(req, res) {
    return getMyFavorites(req, res, findMyRestaurantFavorites);
}

// export async function createAttractionFavorite(req, res) {
async function createFavorite(req, res, insertFavorite, placeName) {   
    const token = getBearerToken(req);

    if (!token) {
        return res.status(401).json({
            message: "즐겨찾기에 저장하려면 로그인해 주세요.",
        });
    }

    const { id } = req.params;
    if (!isValidId(id)) {
        // return res.status(400).json({ message: "잘못된 관광지 ID입니다." });
        return res.status(400).json({ message: `잘못된 ${placeName} ID입니다.` });
    }

    try {
        const { data, error } = await supabase.auth.getUser(token);

        if (error) {
            if ([400, 401, 403].includes(error.status)) {
                return res.status(401).json({ message: "다시 로그인해 주세요." });
            }
            throw error;
        }

        if (!data.user) {
            return res.status(401).json({ message: "다시 로그인해 주세요." });
        }

        // 관광지 번호는 주소에서, 회원 ID는 검증한 토큰에서 가져와요.
        // const favorite = await insertAttractionFavorite(id, data.user.id, token);
        const favorite = await insertFavorite(id, data.user.id, token);
        return res.status(201).json(favorite);
    } catch (error) {
        if (error.code === "23505") {
            // return res.status(409).json({ message: "이미 저장한 관광지입니다." });
            return res.status(409).json({ message: `이미 저장한 ${placeName}입니다.` });
        }

        if (error.code === "23503") {
            // return res.status(404).json({ message: "관광지 또는 회원정보를 찾을 수 없습니다." });
            return res.status(404).json({ message: `${placeName} 또는 회원정보를 찾을 수 없어요.` });
        }

        console.error("즐겨찾기 저장 실패:", error.message);
        return res.status(500).json({ message: "즐겨찾기에 담지 못했어요." });
    }
}

export function createAttractionFavorite(req, res) {
    return createFavorite(req, res, insertAttractionFavorite, "관광지");
}

export function createRestaurantFavorite(req, res) {
    return createFavorite(req, res, insertRestaurantFavorite, "맛집");
}

// export async function removeAttractionFavorite(req, res) {
async function removeFavorite(req, res, deleteFavorite, placeName) {
    const token = getBearerToken(req);

    if (!token) {
        return res.status(401).json({
            message: "즐겨찾기를 해제하려면 로그인해 주세요.",
        });
    }

    const { id } = req.params;
    if (!isValidId(id)) {
        // return res.status(400).json({ message: "잘못된 관광지 ID입니다." });
        return res.status(400).json({ message: `잘못된 ${placeName} ID입니다.` });
    }

    try {
        const { data, error } = await supabase.auth.getUser(token);

        if (error) {
            if ([400, 401, 403].includes(error.status)) {
                return res.status(401).json({ message: "다시 로그인해 주세요." });
            }
            throw error;
        }

        if (!data.user) {
            return res.status(401).json({ message: "다시 로그인해 주세요." });
        }

        // const deletedFavorite = await deleteAttractionFavorite(id, data.user.id, token);
        const deletedFavorite = await deleteFavorite(id, data.user.id, token);

        if (deletedFavorite === null) {
            return res.status(404).json({ message: "즐겨찾기에 저장된 장소가 없어요." });
        }

        return res.json(deletedFavorite);
    } catch (error) {
        console.error("즐겨찾기 해제 실패:", error.message);
        return res.status(500).json({ message: "즐겨찾기를 해제하지 못했어요." });
    }
}

export function removeAttractionFavorite(req, res) {
    return removeFavorite(req, res, deleteAttractionFavorite, "관광지");
}

export function removeRestaurantFavorite(req, res) {
    return removeFavorite(req, res, deleteRestaurantFavorite, "맛집");
}