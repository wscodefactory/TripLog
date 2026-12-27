import { supabase } from "../config/dbConnect.js";
import {
    deleteMyJournalEntry,
    findMyJournalEntries,
    insertJournalEntry,
    updateMyJournalEntry,
} from "../models/journalModel.js";
import { getBearerToken } from "../utils/requestParams.js";

const entryIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function getJournalUserId(token) {
    const { data, error } = await supabase.auth.getUser(token);
    if (error) {
        if ([400, 401, 403].includes(error.status)) return null;
        throw error;
    }
    return data.user?.id ?? null;
}

export async function getMyJournalEntries(req, res) {
    res.set("Cache-Control", "private, no-store");

    const token = getBearerToken(req);

    if (!token) {
        return res.status(401).json({ message: "로그인 후 이용해주세요." });
    }

    try {
        const userId = await getJournalUserId(token);
        if (!userId) {
            return res.status(401).json({ message: "다시 로그인해주세요." });
        }

        const entries = await findMyJournalEntries(userId, token);
        return res.json(entries);
    } catch (error) {
        console.error("여행기록 조회 실패:", error.message);
        return res.status(500).json({ message: "여행기록을 불러오지 못했어요." });
    }
}

function isValidTravelDate(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }

    if (value.startsWith("0000-")) return false;

    const parsed = new Date(`${value}T00:00:00Z`);
    return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function isValidWalkPoint(point) {
    if (point === null || typeof point !== "object") return false;

    const { lat, lng, name, address, customName, memo } = point;
    return (
        Number.isFinite(lat) &&
        lat >= -90 &&
        lat <= 90 &&
        Number.isFinite(lng) &&
        lng >= -180 &&
        lng <= 180 &&
        (name === undefined || typeof name === "string") &&
        (address === undefined || typeof address === "string") &&
        (customName === undefined || typeof customName === "boolean") &&
        (memo === undefined || typeof memo === "string")
    );
}

function isValidGpsPoint(point, index, track) {
    if (point === null || typeof point !== "object") return false;

    const { lat, lng, timestamp } = point;

    if (!Number.isFinite(lat) || lat < -90 || lat > 90) return false;
    if (!Number.isFinite(lng) || lng < -180 || lng > 180) return false;

    if (!Number.isFinite(timestamp) || timestamp < 0) return false;
    if (!Number.isFinite(new Date(timestamp).getTime())) return false;

    return index === 0 || timestamp > track[index - 1].timestamp;
}

export async function saveJournalEntry(req, res) {
    const token = getBearerToken(req);
    if (!token) {
        return res.status(401).json({ message: "여행 기록을 쓰려면 로그인해주세요." });
    }

    const { entryId } = req.params;
    if (entryId !== undefined && !entryIdPattern.test(entryId)) {
        return res.status(400).json({ message: "여행 기록 ID를 확인해 주세요." });
    }

    const { title, date, note, walk_points, gps_track, photos, budget, costs, guest_source_id } = req.body ?? {};
    if (guest_source_id !== undefined && (entryId !== undefined || typeof guest_source_id !== "string" ||
        !guest_source_id.trim() || guest_source_id.length > 128)) {
        return res.status(400).json({ message: "가져올 여행 기록 ID를 확인해 주세요." });
    }

    if (typeof title !== "string" || !title.trim() || [...title.trim()].length > 100) {
        return res.status(400).json({ message: "제목을 1~100자로 입력해주세요." });
    }
    if (!isValidTravelDate(date)) {
        return res.status(400).json({ message: "여행 날짜를 확인해 주세요." });
    }
    if (typeof note !== "string" || !note.trim()) {
        return res.status(400).json({ message: "여행 이야기를 입력해주세요." });
    }
    if (
        walk_points !== undefined &&
        (!Array.isArray(walk_points) || !walk_points.every(isValidWalkPoint))
    ) {
        return res.status(400).json({ message: "방문 장소의 좌표, 이름과 메모를 확인해 주세요." });
    }

    if (budget != null && (!Number.isSafeInteger(budget) || budget < 0 || budget > 9999999999)) {
        return res.status(400).json({message:"예산은 0~9,999,999,999원까지 입력해 주세요."});
    }
    if (costs !== undefined && (!Array.isArray(costs) || costs.length !== 4 ||
        !costs.every(v => Number.isInteger(v) && v >= 0 && v <= 999999999))) {
        return res.status(400).json({message:"경비는 항목별로 0~999,999,999원까지 입력해 주세요."});
    }
    if (photos !== undefined && (!Array.isArray(photos) || photos.length > 3 ||
        !photos.every(p => typeof p === "string" && p.length <= 320000 && /^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/]+=*$/.test(p)))) {
        return res.status(400).json({ message: "사진 형식이나 크기를 확인해 주세요." });
    }
    if (gps_track !== undefined && (!Array.isArray(gps_track) || !gps_track.every(isValidGpsPoint))) {
        return res.status(400).json({ message: "GPS 트랙의 좌표와 타임스탬프를 확인해 주세요." });
    }

    try {
        const userId = await getJournalUserId(token);
        if (!userId) {
            return res.status(401).json({ message: "다시 로그인해주세요." });
        }

        const changes = { title: title.trim(), date, note: note.trim() };
        if (budget !== undefined) changes.budget = budget;
        if (costs !== undefined) changes.costs = costs;
        if (photos !== undefined) changes.photos = photos;
        if (walk_points !== undefined) {
            changes.walk_points = walk_points.map(({ lat, lng, name, address, customName, memo }) => ({
                lat,
                lng,
                name: name?.trim(),
                address: address?.trim(),
                customName,
                memo: memo?.trim(),
            }));
        }

        if (gps_track !== undefined) {
            changes.gps_track = gps_track.map(({ lat, lng, timestamp }) => ({ lat, lng, timestamp }));
        }

        if (entryId !== undefined) {
            const updated = await updateMyJournalEntry(entryId, userId, changes, token);
            if (!updated) {
                return res.status(404).json({ message: "수정할 여행 기록을 찾지 못했어요." });
            }
            return res.json(updated);
        }

        const entry = await insertJournalEntry({ ...changes, guest_source_id }, token);
        return res.status(201).json(entry);
    } catch (error) {
        console.error("여행 기록 저장 실패:", error.message);
        return res.status(500).json({ message: "여행 기록을 저장하지 못했어요." });
    }
}

export async function deleteJournalEntry(req, res) {
    const token = getBearerToken(req);
    if (!token) return res.status(401).json({ message: "여행 기록을 삭제하려면 로그인해 주세요." });

    const { entryId } = req.params;
    if (!entryIdPattern.test(entryId)) {
        return res.status(400).json({ message: "여행 기록 ID를 확인해 주세요." });
    }
    try {
        const userId = await getJournalUserId(token);
        if (!userId) return res.status(401).json({ message: "다시 로그인해주세요." });

        const deleted = await deleteMyJournalEntry(entryId, userId, token);
        if (!deleted) return res.status(404).json({ message: "삭제할 여행 기록을 찾지 못했어요." });
        return res.json(deleted);
    } catch (error) {
        console.error("여행 기록 삭제 실패:", error.message);
        return res.status(500).json({ message: "여행 기록을 삭제하지 못했어요." });
    }
}
