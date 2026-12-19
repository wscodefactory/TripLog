import { supabaseAdmin } from "../config/supabaseAdmin.js";
import { isValidId } from "../utils/requestParams.js";
import { fieldsByKind } from "../services/catalogTranslation.js";
import {
    fillTranslations, localizedRow, matchesQuery, sourceText, targets, translationRecord,
} from "../services/catalogRecords.js";

export async function readTranslations(kind, ids) {
    if (ids?.length === 0) return new Map();
    const column = kind + "_id";
    let query = supabaseAdmin.from("catalog_translations").select(`${column},source,en,ja`);
    query = ids ? query.in(column, ids) : query.not(column, "is", null);
    const { data, error } = await query;
    if (error) throw error;
    return new Map(data.map(record => [record[column], record]));
}

export async function writeTranslations(kind, rows) {
    if (!rows.length) return;
    const { error } = await supabaseAdmin.from("catalog_translations")
        .upsert(rows.map(row => translationRecord(kind, row)), { onConflict: kind + "_id" });
    if (error) throw error;
}

async function availableTranslations(kind, ids) {
    try {
        return await readTranslations(kind, ids);
    } catch (error) {
        console.warn("저장된 번역을 읽지 못했어요.", kind, error.code);
        return new Map();
    }
}

export async function localizedAttraction(row) {
    const saved = await availableTranslations("attraction", [row.id]);
    return localizedRow("attraction", row, saved.get(row.id));
}

// 공개 조회가 허용한 행에만 번역을 붙여요. 목록은 원문과 번역을 동시에 읽어요.
export async function catalogResponse(query, kind, loadRows) {
    const legacy = targets.includes(query.lang);
    const ids = legacy ? String(query.ids ?? "").split(",") : undefined;
    if (ids && (ids.length > 12 || !ids.every(isValidId))) return [];
    const loading = loadRows(ids);
    const translations = kind === "menu" && !ids
        ? loading.then(rows => availableTranslations(kind, rows.map(row => row.id)))
        : availableTranslations(kind, ids);
    const [rows, saved] = await Promise.all([loading, translations]);
    const result = rows.map(row => localizedRow(kind, row, saved.get(row.id)));
    if (legacy) {
        return result.map(row => {
            const source = sourceText(kind, row);
            return { id: row.id, source, text: { ...source, ...row.translations[query.lang] } };
        });
    }
    return query.q ? result.filter(row => matchesQuery(row, query.q)) : result;
}

// 먼저 권한을 확인한 관리자의 변경만 번역해요. 가격·사진만 수정할 때는 호출하지 않아요.
export async function prepareCatalogSave(kind, changes, current) {
    const saved = current ? (await availableTranslations(kind, [current.id])).get(current.id) : null;
    const source = {};
    for (const field of fieldsByKind[kind]) {
        if (changes[field] !== undefined && changes[field] !== current?.[field]) {
            source[field] = changes[field];
        }
    }

    const draft = localizedRow(kind, source);
    await Promise.all(targets.map(async lang => {
        try {
            await fillTranslations(kind, [draft], lang);
        } catch (error) {
            console.warn("번역을 보류하고 원문을 저장해요.", kind, lang, error.status);
        }
    }));

    const columns = {};
    if (kind !== "menu") {
        for (const field of ["name", "address"]) {
            if (!Object.hasOwn(source, field)) continue;
            for (const lang of targets) columns[field + "_" + lang] = draft.translations[lang][field] ?? null;
        }
    }

    async function finish(row) {
        if (!row) return row;
        const result = localizedRow(kind, row, saved);
        if (Object.keys(source).length) {
            for (const lang of targets) {
                for (const [field, value] of Object.entries(draft.translations[lang])) {
                    if (row[field] === source[field]) result.translations[lang][field] = value;
                }
            }
            try {
                await writeTranslations(kind, [result]);
            } catch (error) {
                // 원문 저장은 이미 완료됐으므로 등록 재시도로 중복이 생기지 않게 해요.
                console.warn("번역 저장을 보류했어요.", kind, row.id, error.code);
            }
        }
        return result;
    }
    return { columns, finish };
}
