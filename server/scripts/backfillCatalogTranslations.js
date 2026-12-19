// node --env-file=.env server/scripts/backfillCatalogTranslations.js [--apply] [--limit=10]
import { supabase } from "../config/dbConnect.js";
import { readTranslations, writeTranslations } from "../models/catalogTranslations.js";
import { setTimeout as wait } from "node:timers/promises";
import { fieldsByKind, translateBatch } from "../services/catalogTranslation.js";
import { fillTranslations, localizedRow, missingText, targets } from "../services/catalogRecords.js";

const apply = process.argv.includes("--apply");
const limit = process.argv.find(arg => arg.startsWith("--limit="))?.slice(8);
let remaining = limit === undefined ? Infinity : Number(limit);
if (limit !== undefined && (!Number.isSafeInteger(remaining) || remaining < 1)) throw new Error("Invalid limit");

const sources = {
    attraction: "attraction_catalog",
    restaurant: "restaurant_catalog",
    menu: "restaurant_menus",
};

function incomplete(kind, row) {
    return targets.some(lang => Object.keys(missingText(kind, row, lang)).length);
}

// 일괄 작업에서만 호출 간격을 두고 분당 사용량 제한이면 안내된 시간 후 재시도해요.
let nextCall = 0;
async function pacedTranslation(items, lang, kind) {
    for (let attempt = 0; ; attempt++) {
        const start = Math.max(Date.now(), nextCall);
        nextCall = start + 5100;
        await wait(start - Date.now());
        try {
            return await translateBatch(items, lang, kind);
        } catch (error) {
            const message = error.message ?? "";
            const quota = message.match(/(?:GenerateRequests|GenerateContent|GenerateTokens)[a-zA-Z0-9_]+/g);
            if (error.status === 429) console.warn("제한", quota, message.match(/retry in [\d.]+s/i)?.[0]);
            if (attempt >= 2 || /per.?day/i.test(message) || ![429, 503, 504].includes(error.status)) throw error;
            const seconds = Number(message.match(/retry in ([\d.]+)s/i)?.[1] ?? 60);
            await wait((seconds + 2) * 1000);
        }
    }
}

async function backfill(kind, table) {
    const fields = ["id", ...fieldsByKind[kind]];
    if (kind !== "menu") fields.push("name_en", "name_ja", "address_en", "address_ja");
    let cursor = 0;
    let count = 0;
    let pending = 0;
    let skipped = 0;
    const batchSize = kind === "menu" ? 60 : kind === "restaurant" ? 30 : 20;
    const concurrency = 2;
    let processed = 0;

    while (remaining > 0) {
        const { data, error } = await supabase.from(table).select(fields.join(","))
            .gt("id", cursor).order("id").limit(120);
        if (error) throw error;
        if (!data.length) break;
        cursor = data.at(-1).id;
        count += data.length;
        const records = await readTranslations(kind, data.map(row => row.id));
        const rows = data.map(row => localizedRow(kind, row, records.get(row.id)))
            .filter(row => incomplete(kind, row)).slice(0, remaining);
        pending += rows.length;
        remaining -= rows.length;
        if (!apply) continue;

        async function processBatch(batch) {
            const results = await Promise.allSettled(targets.map(lang => fillTranslations(kind, batch, lang, pacedTranslation)));

            // 번역 중에 관리자가 수정했거나 삭제한 행은 건너뛰어요.
            const { data: latest, error: readError } = await supabase.from(table)
                .select(fields.join(",")).in("id", batch.map(row => row.id));
            if (readError) throw readError;
            const unchanged = batch.filter(row => latest.some(item =>
                item.id === row.id && fields.every(field => item[field] === row[field])));
            const completed = unchanged.filter(row => targets.some(lang => Object.keys(row.translations[lang]).length));
            await writeTranslations(kind, completed);
            skipped += batch.length - completed.filter(row => !incomplete(kind, row)).length;
            processed += batch.length;
            console.log(kind, "처리", processed, "미완료", skipped);
            const failed = results.find(result => result.status === "rejected");
            if (failed) throw failed.reason;
        }

        // 실패 시 진행 중인 묶음까지 저장한 뒤 중단해요.
        for (let i = 0; i < rows.length; i += concurrency * batchSize) {
            const jobs = [];
            for (let j = i; j < Math.min(rows.length, i + concurrency * batchSize); j += batchSize) {
                jobs.push(processBatch(rows.slice(j, j + batchSize)));
            }
            const settled = await Promise.allSettled(jobs);
            const failure = settled.find(item => item.status === "rejected");
            if (failure) throw failure.reason;
        }
    }
    console.log({ kind, scanned: count, missingBefore: pending, skipped });
    if (skipped) process.exitCode = 1;
}

try {
    for (const [kind, table] of Object.entries(sources)) {
        if (!remaining) break;
        await backfill(kind, table);
    }
} catch (error) {
    console.error("일괄 번역 중단. 재실행 시 비어 있는 번역부터 이어집니다.", error.status ?? error.code ?? error.name);
    process.exitCode = 1;
}
