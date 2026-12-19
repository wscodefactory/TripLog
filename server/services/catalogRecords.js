import { fieldsByKind, translateBatch } from "./catalogTranslation.js";

export const targets = ["en", "ja"];

export function sourceText(kind, row) {
    return Object.fromEntries(fieldsByKind[kind].map(field => [field, row[field] ?? null]));
}

// 원문이 바뀐 필드에는 이전 번역을 노출하지 않아요. 기존 이름·주소 번역도 재사용해요.
export function localizedRow(kind, row, saved) {
    const translations = { en: {}, ja: {} };
    for (const field of fieldsByKind[kind]) {
        if (!row[field]) continue;
        for (const lang of targets) {
            const prior = saved?.source[field] === row[field] ? saved[lang][field] : null;
            const value = prior || row[`${field}_${lang}`];
            if (value) translations[lang][field] = value;
        }
    }
    return { ...row, translations };
}

export function missingText(kind, row, lang) {
    return Object.fromEntries(Object.entries(sourceText(kind, row))
        .filter(([field, value]) => value && !row.translations[lang][field]));
}

// 언어별로 빠진 항목만 보내고 같은 메뉴가 여럿이면 한 번만 번역해요.
export async function fillTranslations(kind, rows, lang, translate = translateBatch) {
    const unique = new Map();
    const keys = rows.map(row => {
        const source = missingText(kind, row, lang);
        if (!Object.keys(source).length) return null;
        const key = JSON.stringify(source);
        if (!unique.has(key)) unique.set(key, { id: unique.size + 1, key, source });
        return key;
    });
    if (!unique.size) return;
    const results = await translate([...unique.values()], lang, kind);
    rows.forEach((row, index) => {
        const result = results.get(keys[index]);
        if (!result) return;
        for (const field of Object.keys(unique.get(keys[index]).source)) {
            if (result[field]) row.translations[lang][field] = result[field];
        }
    });
}

export function translationRecord(kind, row) {
    return {
        [kind + "_id"]: row.id,
        source: sourceText(kind, row),
        en: row.translations.en,
        ja: row.translations.ja,
    };
}

export function matchesQuery(row, query) {
    const labels = [row, row.translations.en, row.translations.ja];
    const text = labels.flatMap(label => [label.name, label.address]).join(" ").toLowerCase();
    return query.toLowerCase().split(/\s+/).every(word => text.includes(word));
}
