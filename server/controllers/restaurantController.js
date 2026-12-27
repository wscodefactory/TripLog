import { getBearerToken, isValidId } from "../utils/requestParams.js";
import {
    findAllRestaurants,
    searchRestaurants,
    findRestaurantTextById,
    insertRestaurant,
    updateRestaurantById,
    deleteRestaurantById,
    findMenuByRestaurantId,
    insertRestaurantMenu,
    updateRestaurantMenuById,
    deleteRestaurantMenuById,
} from "../models/restaurantModel.js";
import { readPlaceDetails } from "../utils/readPlaceDetails.js";
import { readBusinessHours } from "../utils/readBusinessHours.js";
import { catalogResponse, prepareCatalogSave } from "../models/catalogTranslations.js";
import { supabase } from "../config/dbConnect.js";

// export async function getAllRestaurants(req, res) {
//     try {
//         return res.json(await catalogResponse(req.query, "restaurant", findAllRestaurants));
//     } catch (error) {
//         console.error("맛집 목록 조회 실패: ", error.message);
//         return res.status(500).json({ message: "맛집 목록을 불러오지 못했어요." });
//     }
// }
export async function getAllRestaurants(req, res) {
    try {
        const { q, region, category } = req.query;

        if (q !== undefined || region !== undefined || category !== undefined) {
            const filter = [q, region, category];

            if (filter.some(value => value !== undefined && typeof value !== "string")) {
                return res.status(400).json({ message: "검색 조건은 항목마다 하나씩 입력해 주세요." });
            }

            const restaurants = await catalogResponse({ q: q?.trim() }, "restaurant", () => searchRestaurants({
                region: region?.trim(),
                category: category?.trim(),
            }));

            return res.json(restaurants);
        }

        const result = await catalogResponse(req.query, "restaurant", findAllRestaurants);
        return res.json(result);
    } catch (error) {
        console.error("맛집 목록 조회 실패: ", error.message);
        return res.status(500).json({ message: "맛집 목록을 불러오지 못했어요." });
    }
}

export async function createRestaurant(req, res) {
    const token = getBearerToken(req);

    if (!token) {
        return res.status(401).json({ message: "맛집을 등록하려면 로그인해 주세요." });
    }

    const body = req.body ?? {};
    const { name, address, phone, description } = body;

    if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({ message: "맛집 이름을 입력해 주세요." });
    }

    const optionalFields = [address, phone, description];
    if (optionalFields.some(value => value != null && typeof value !== "string")) {
        return res.status(400).json({ message: "주소, 전화번호, 소개는 문자로 입력해 주세요." });
    }

    const { details, error: detailsError } = readPlaceDetails(body, "food_category");
    if (detailsError) return res.status(400).json({ message: detailsError });

    const { details: hoursDetails, error: hoursError } = readBusinessHours(body);

    if (hoursError) {
        return res.status(400).json({ message: hoursError });
    }

    const restaurant = {
        name: name.trim(),
        address: address?.trim() || null,
        phone: phone?.trim() || null,
        description: description?.trim() || null,
        ...details,
        ...hoursDetails,
    };

    try {
        // const savedRestaurant = await insertRestaurant(restaurant, token);
        const { data: authData, error: authError } = await supabase.auth.getUser(token);

        if (authError || !authData.user) {
            return res.status(401).json({ message: "다시 로그인해 주세요." });
        }

        if (authData.user.id !== process.env.VITE_ADMIN_USER_ID) {
            return res.status(403).json({ message: "맛집 등록 권한이 없어요." });
        }

        const translation = await prepareCatalogSave("restaurant", restaurant);

        const savedRestaurant = await insertRestaurant({ ...restaurant, ...translation.columns }, token);

        return res.status(201).json(await translation.finish(savedRestaurant));
    } catch (error) {
        if (error.code === "PGRST301" || error.code === "PGRST303") {
            return res.status(401).json({ message: "다시 로그인해 주세요." });
        }
        if (error.code === "42501") {
            return res.status(403).json({ message: "맛집 등록 권한이 없어요." });
        }

        console.error("맛집 등록 실패: ", error.message);
        return res.status(500).json({ message: "맛집을 등록하지 못했어요." });
    }
}

export async function getRestaurantMenu(req, res) {
    const { id } = req.params;

    if (!isValidId(id)) {
        return res.status(400).json({ message: "잘못된 맛집 ID입니다." });
    }

    try {
        // 숫자만 표시할 수 있는 이전 버전에는 정가 메뉴만 내려줍니다.
        return res.json(await catalogResponse(req.query, "menu", async ids => {
            const rows = await findMenuByRestaurantId(id, ids);
            return req.query.includeInquiry === "1" ? rows : rows.filter(row => row.price != null);
        }));
    } catch (error) {
        console.error("맛집 메뉴 조회 실패: ", error.message);
        return res.status(500).json({ message: "맛집 메뉴를 불러오지 못했어요." });
    }
}

export async function updateRestaurant(req, res) {
    const token = getBearerToken(req);

    if (!token) {
        return res.status(401).json({ message: "수정하려면 로그인해 주세요." });
    }

    const { id } = req.params;
    if (!isValidId(id)) {
        return res.status(400).json({ message: "잘못된 맛집 ID입니다." });
    }

    const body = req.body ?? {};
    const { name, address, phone, description } = body;

    if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({ message: "맛집 이름을 입력해 주세요." });
    }

    const optionalFields = [address, phone, description];
    if (optionalFields.some(value => value != null && typeof value !== "string")) {
        return res.status(400).json({ message: "주소, 전화번호, 소개는 문자로 입력해 주세요." });
    }

    const { details, error: detailsError } = readPlaceDetails(body, "food_category");
    if (detailsError) return res.status(400).json({ message: detailsError });

    const { details: hoursDetails, error: hoursError } = readBusinessHours(body);
    if (hoursError) {
        return res.status(400).json({ message: hoursError });
    }

    const restaurant = {
        name: name.trim(),
        address: address?.trim() || null,
        phone: phone?.trim() || null,
        description: description?.trim() || null,
        ...details,
        ...hoursDetails,
    };

    try {
        // const updatedRestaurant = await updateRestaurantById(id, restaurant, token, body.previous_image_url);
        const { data: authData, error: authError } = await supabase.auth.getUser(token);

        if (authError || !authData.user) {
            return res.status(401).json({ message: "다시 로그인해주세요." });
        }

        if (authData.user.id !== process.env.VITE_ADMIN_USER_ID) {
            return res.status(403).json({ message: "맛집 수정 권한이 없어요." });
        }
        const current = await findRestaurantTextById(id, token);

        if (!current) {
            return res.status(404).json({ message: "수정할 수 있는 맛집을 찾지 못했어요." });
        }

        const { name: newName, address: newAddress, ...otherChanges } = restaurant;
        const changedText = {};

        if (newName !== current.name) {
            changedText.name = newName;
        }

        if (body.address !== undefined && newAddress !== current.address) {
            changedText.address = newAddress;
        }

        const translation = await prepareCatalogSave("restaurant", { ...otherChanges, ...changedText }, current);

        const updatedRestaurant = await updateRestaurantById(
            id,
            { ...otherChanges, ...changedText, ...translation.columns },
            token,
            body.previous_image_url,
            body.previous_image_urls,
        );

        return res.status(200).json(await translation.finish(updatedRestaurant));
    } catch (error) {
        if (error.code === "PHOTO_CONFLICT") return res.status(409).json({ message: error.message });
        if (error.code === "PGRST301" || error.code === "PGRST303") {
            return res.status(401).json({ message: "다시 로그인해 주세요." });
        }
        if (error.code === "42501") {
            return res.status(403).json({ message: "수정 권한이 없어요." });
        }

        console.error("맛집 수정 실패: ", error.message);
        return res.status(500).json({ message: "맛집 정보를 수정하지 못했어요." });
    }
}

// export async function createRestaurantMenu(req, res) {
//     const token = req.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];

//     if (!token) {
//         return res.status(401).json({ message: "메뉴를 등록하려면 로그인하십시오." });
//     }

//     const { id } = req.params;
//     if (!/^[1-9]\d*$/.test(id) || BigInt(id) > 9223372036854775807n) {
//         return res.status(400).json({ message: "잘못된 맛집 ID입니다." });
//     }
export async function saveRestaurantMenu(req, res) {
    const { id, menuId } = req.params;
    const isUpdate = menuId !== undefined;
    const action = isUpdate ? "수정" : "등록";
    const token = getBearerToken(req);

    if (!token) {
        return res.status(401).json({
            message: `메뉴를 ${action}하려면 로그인해 주세요.`,
        });
    }

    if (!isValidId(id)) {
        return res.status(400).json({ message: "잘못된 맛집 ID입니다." });
    }

    if (isUpdate && !isValidId(menuId)) {
        return res.status(400).json({ message: "잘못된 메뉴 ID입니다." });
    }

    const { name, price, description } = req.body ?? {};

    if (typeof name !== "string" || !name.trim() || [...name.trim()].length > 100) {
        return res.status(400).json({
            message: "메뉴 이름을 1~100자 사이로 입력해 주세요.",
        });
    }
    if (req.body.priceOnRequest === true ? price !== null :
        !Number.isInteger(price) || price < 0 || price > 2147483647) {
        return res.status(400).json({
            message: "가격을 다시 입력해주세요",
        });
    }
    if (description != null && typeof description !== "string") {
        return res.status(400).json({
            message: "메뉴 설명은 문자로 입력해 주세요.",
        });
    }

    const menu = {
        name: name.trim(),
        price,
        description: description?.trim() || null,
    };

    try {
        const { data, error } = await supabase.auth.getUser(token);
        if (error || !data.user) return res.status(401).json({ message: "다시 로그인해 주세요." });
        if (data.user.id !== process.env.VITE_ADMIN_USER_ID) {
            return res.status(403).json({ message: `메뉴 ${action} 권한이 없어요.` });
        }

        const current = isUpdate ? (await findMenuByRestaurantId(id, [menuId]))[0] : null;
        if (isUpdate && !current) return res.status(404).json({ message: "수정할 메뉴를 찾지 못했어요." });
        const translation = await prepareCatalogSave("menu", menu, current);
        if (isUpdate) {
            const updatedMenu = await updateRestaurantMenuById(id, menuId, menu, token);

            if (updatedMenu === null) {
                return res.status(404).json({
                    message: "수정할 수 있는 메뉴를 찾지 못했어요.",
                });
            }

            return res.status(200).json(await translation.finish(updatedMenu));
        }

        const savedMenu = await insertRestaurantMenu(id, menu, token);
        return res.status(201).json(await translation.finish(savedMenu));
    } catch (error) {
        if (error.code === "PGRST301" || error.code === "PGRST303") {
            return res.status(401).json({
                message: "다시 로그인해 주세요.",
            });
        }
        if (error.code === "42501") {
            return res.status(403).json({
                // message: "메뉴 등록 권한이 없습니다."
                message: `메뉴 ${action} 권한이 없어요.`,
            });
        }
        if (error.code === "23503") {
            return res.status(404).json({
                message: "해당 맛집을 찾을 수 없어요.",
            });
        }

        // console.error("맛집 메뉴 등록 실패: ", error.message);
        // return res.status(500).json({ message: "맛집 메뉴 등록 실패" });
        console.error(`맛집 메뉴 ${action} 실패: `, error.message);
        return res.status(500).json({ message: `메뉴를 ${action}하지 못했어요.` });
    }
}

export async function deleteRestaurantMenu(req, res) {
    const token = getBearerToken(req);

    if (!token) {
        return res.status(401).json({ message: "메뉴를 삭제하려면 로그인해 주세요." });
    }

    const { id, menuId } = req.params;

    for (const value of [id, menuId]) {
        if (!isValidId(value)) {
            return res.status(400).json({ message: "잘못된 ID입니다." });
        }
    }

    try {
        const deleteMenu = await deleteRestaurantMenuById(id, menuId, token);

        if (deleteMenu === null) {
            return res.status(404).json({
                message: "삭제할 수 있는 메뉴를 찾지 못했어요.",
            });
        }

        return res.status(200).json(deleteMenu);
    } catch (error) {
        if (error.code === "PGRST301" || error.code === "PGRST303") {
            return res.status(401).json({
                message: "다시 로그인해 주세요.",
            });
        }
        if (error.code === "42501") {
            return res.status(403).json({
                message: "메뉴 삭제 권한이 없어요.",
            });
        }

        console.error("메뉴 삭제 실패: ", error.message);
        return res.status(500).json({ message: "메뉴를 삭제하지 못했어요." });
    }
}

export async function deleteRestaurant(req, res) {
    const token = getBearerToken(req);

    if (!token) {
        return res.status(401).json({ message: "맛집을 삭제하려면 로그인해 주세요." });
    }

    const { id } = req.params;

    if (!isValidId(id)) {
        return res.status(400).json({ message: "잘못된 맛집 ID입니다." });
    }

    try {
        const deletedRestaurant = await deleteRestaurantById(id, token);

        if (deletedRestaurant === null) {
            return res.status(404).json({
                message: "삭제할 수 있는 맛집을 찾지 못했어요.",
            });
        }

        return res.status(200).json(deletedRestaurant);
    } catch (error) {
        if (error.code === "PGRST301" || error.code === "PGRST303") {
            return res.status(401).json({
                message: "다시 로그인해 주세요.",
            });
        }
        if (error.code === "42501") {
            return res.status(403).json({
                message: "맛집 삭제 권한이 없어요.",
            });
        }
        if (error.code === "23503") {
            return res.status(409).json({
                message: "이 맛집과 연결된 정보가 있어 삭제할 수 없어요.",
            });
        }

        console.error("맛집 삭제 실패: ", error.message);
        return res.status(500).json({ message: "맛집을 삭제하지 못했어요." });
    }
}
