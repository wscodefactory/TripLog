import { getBearerToken, isValidId } from "../utils/requestParams.js";
import {
    findAllAttractions,
    searchAttractions,
    findAttractionById,
    insertAttraction,
    updateAttractionById,
    deleteAttractionById,
} from "../models/attractionModel.js";
import { readPlaceDetails } from "../utils/readPlaceDetails.js";
import { finishPlaceDeletion } from "../services/deletePlacePhoto.js";
import { catalogResponse, localizedAttraction, prepareCatalogSave } from "../models/catalogTranslations.js";
import { supabase } from "../config/dbConnect.js";

// export async function getAllAttractions(req, res) {
//     try {
//         res.json(await catalogResponse(req.query, "attraction", findAllAttractions));
//     }
//     catch (error) {
//         console.error("장소 목록 조회 실패: ", error.message);
//         res.status(500).json({ message: "관광지 목록을 불러오지 못했어요."})
//     }
// }
export async function getAllAttractions(req, res) {
    try {
        const { q, region, category } = req.query;

        if (q !== undefined || region !== undefined || category !== undefined) {
            const filter = [q, region, category];

            if (filter.some(value => value !== undefined && typeof value !== "string")) {
                return res.status(400).json({ message: "검색 조건은 항목마다 하나씩 입력해 주세요." });
            }

            const attractions = await catalogResponse({ q: q?.trim() }, "attraction", () => searchAttractions({
                region: region?.trim(),
                category: category?.trim()
            }));

            return res.json(attractions);
        }

        const result = await catalogResponse(req.query, "attraction", findAllAttractions);
        return res.json(result);
    } catch (error) {
        console.error("관광지 목록 조회 실패: ", error.message);
        return res.status(500).json({ message: "관광지 목록을 불러오지 못했어요." });
    }
}

export async function getAttractionById(req, res) {

    const { id } = req.params;

    if (!isValidId(id)) {
        return res.status(400).json({ message: "잘못된 장소 ID입니다." });
    }

    try {
        const attraction = await findAttractionById(id);
        if (attraction === null) {
            return res.status(404).json({ message: "해당 관광지를 찾을 수 없어요." });
        }

        return res.json(await localizedAttraction(attraction));
    }
    catch (error) {
        console.error("장소 조회 실패: ", error.message);
        return res.status(500).json({ message: "관광지 정보를 불러오지 못했어요." });
    }
}

export async function createAttraction(req, res) {
    const token = getBearerToken(req);

    if (!token) {
        return res.status(401).json({ message: "등록하려면 로그인해 주세요." });
    }

    const body = req.body ?? {};
    const { name, address, phone, description } = body;

    if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({ message: "관광지 이름을 입력해 주세요." });
    }

    const optionalFields = [address, phone, description];
    if (optionalFields.some(value => value != null && typeof value !== "string")) {
        return res.status(400).json({ message: "주소, 전화번호, 소개를 글자로 입력해 주세요." });
    }

    const { details, error: detailsError } = readPlaceDetails(body, "category");
    if (detailsError) return res.status(400).json({ message: detailsError });
    if (!details.category) return res.status(400).json({ message: "목록에서 관광지 종류를 선택해 주세요." });

    const attraction = {
        name: name.trim(),
        address: address?.trim() || null,
        phone: phone?.trim() || null,
        description: description?.trim() || null,
        ...details,
    };

    try {
        // const { data, error, status } = await insertAttraction(attraction, token);
        const { data: authData, error: authError } = await supabase.auth.getUser(token);

        if (authError || !authData.user) {
            return res.status(401).json({ message: "다시 로그인해주세요." });
        }

        if (authData.user.id !== process.env.VITE_ADMIN_USER_ID) {
            return res.status(403).json({ message: "등록 권한이 없어요." });
        }

        const translation = await prepareCatalogSave("attraction", attraction);

        const { data, error, status } = await insertAttraction(
            { ...attraction, ...translation.columns },
            token
        );


        if (error) {
            if (status === 401) {
                return res.status(401).json({ message: "등록하려면 로그인해 주세요." });
            }

            if (status === 403 || error.code === "42501") {
                return res.status(403).json({ message: "등록 권한이 없어요." });
            }

            throw error;
        }

        return res.status(201).json(await translation.finish(data));
    }
    catch (error) {
        console.error("장소 등록 실패: ", error.message);
        return res.status(500).json({ message: "관광지 정보를 저장하지 못했어요." });
    }
}

export async function updateAttraction(req, res) {
    const token = getBearerToken(req);
    const { id } = req.params;

    if (!token) {
        return res.status(401).json({ message: "수정하려면 로그인해 주세요." });
    }

    if (!isValidId(id)) {
        return res.status(400).json({ message: "잘못된 장소 ID입니다." });
    }

    const body = req.body ?? {};
    const { name, address, phone, description } = body;

    if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({ message: "관광지 이름을 입력해 주세요." });
    }

    const optionalFields = [address, phone, description];
    if (optionalFields.some(value => value !== null && typeof value !== "string")) {
        return res.status(400).json({
            message: "주소, 전화번호, 소개를 글자로 입력해 주세요."
        });
    }

    const { details, error: detailsError } = readPlaceDetails(body, "category");
    if (detailsError) return res.status(400).json({ message: detailsError });

    const attraction = {
        name: name.trim(),
        address: address?.trim() || null,
        phone: phone?.trim() || null,
        description: description?.trim() || null,
        ...details,
    };

    try {
        // const { data, error, status } = await updateAttractionById(id, attraction, token, body.previous_image_url);
        const { data: authData, error: authError } = await supabase.auth.getUser(token);

        if (authError || !authData.user) {
            return res.status(401).json({ message: "다시 로그인해주세요." });
        }

        if (authData.user.id !== process.env.VITE_ADMIN_USER_ID) {
            return res.status(403).json({ message: "수정 권한이 없어요." });
        }

        const current = await findAttractionById(id);

        if (!current) {
            return res.status(404).json({ message: "수정할 수 있는 장소를 찾지 못했어요." });
        }

        const { name: newName, address: newAddress, ...otherChanges } = attraction;
        const changedText = {};

        if (newName !== current.name) {
            changedText.name = newName;
        }

        if (newAddress !== current.address) {
            changedText.address = newAddress;
        }

        const translation = await prepareCatalogSave("attraction", { ...otherChanges, ...changedText }, current);

        const { data, error, status } = await updateAttractionById(
            id,
            { ...otherChanges, ...changedText, ...translation.columns },
            token,
            body.previous_image_url,
            body.previous_image_urls
        );


        if (error) {
            if (error.code === "PHOTO_CONFLICT") return res.status(409).json({ message: error.message });
            if (status === 401) {
                return res.status(401).json({ message: "다시 로그인해 주세요." });
            }
            if (status === 403 || error.code === "42501") {
                return res.status(403).json({ message: "수정 권한이 없어요." });
            }
            throw error;
        }

        if (data === null) {
            return res.status(404).json({
                message: "수정할 수 있는 장소를 찾지 못했어요."
            });
        }

        return res.status(200).json(await translation.finish(data));
    } catch (error) {
        console.error("장소 수정 실패: ", error.message);
        return res.status(500).json({ message: "관광지 정보를 수정하지 못했어요." });
    }
}

export async function deleteAttraction(req, res) {
    const token = getBearerToken(req);
    const { id } = req.params;

    if (!token) {
        return res.status(401).json({ message: "삭제하려면 로그인해 주세요." });
    }

    if (!isValidId(id)) {
        return res.status(400).json({ message: "잘못된 장소 ID입니다." });
    }

    try {
        const { data, error, status } = await deleteAttractionById(id, token);

        if (error) {
            if (status === 401) {
                return res.status(401).json({ message: "다시 로그인해 주세요." });
            }
            if (status === 403 || error.code === "42501") {
                return res.status(403).json({ message: "삭제 권한이 없어요." });
            }
            throw error;
        }

        if (data === null) {
            return res.status(404).json({
                message: "삭제할 수 있는 장소를 찾지 못했어요."
            });
        }

        return res.status(200).json(await finishPlaceDeletion(data, token));
    } catch (error) {
        console.error("장소 삭제 실패: ", error.message);
        return res.status(500).json({ message: "관광지를 삭제하지 못했어요." });
    }
}
