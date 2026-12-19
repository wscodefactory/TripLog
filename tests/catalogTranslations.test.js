import test from "node:test";
import assert from "node:assert/strict";
import { deviceLanguage, readPreference } from "../src/i18n/languagePreference.ts";
import { catalogText } from "../src/i18n/catalogText.ts";
import {
    fillTranslations, localizedRow, matchesQuery, missingText, translationRecord,
} from "../server/services/catalogRecords.js";

test("선호 언어의 지역 코드와 우선순위를 읽고, 미지원 언어는 영어로 표시한다", () => {
    assert.equal(deviceLanguage(["ko-KR"]), "ko");
    assert.equal(deviceLanguage(["zh-Hant", "JA-jp", "en-US"]), "ja");
    assert.equal(deviceLanguage(["en-GB", "ko"]), "en");
    assert.equal(deviceLanguage(["fr"]), "en");
});

test("자동 선택과 명시적인 한국어 설정을 구분하고 구버전의 영어·일본어를 유지한다", () => {
    function preference(legacy, saved) {
        return readPreference({ getItem: key => key === "triplog.language" ? legacy : saved });
    }
    assert.equal(preference(null), "auto");
    assert.equal(preference("ko"), "auto");
    assert.equal(preference("ja"), "ja");
    assert.equal(preference("en", "ko"), "ko");
    assert.equal(preference("ja", "auto"), "auto");
});

test("원문이 바뀐 항목만 원문으로 돌아가고, 저장된 번역으로 다국어 검색할 수 있다", () => {
    const row = { id: 1, name: "경복궁", address: "서울", description: "수정됨", opening_hours: "오전", closed_days: null };
    const saved = {
        source: { ...row, description: "이전", closed_days: "화" },
        en: { name: "Gyeongbokgung", address: "Seoul", description: "Old", opening_hours: "Morning", closed_days: "Tue" },
        ja: { name: "景福宮" },
    };
    const source = localizedRow("attraction", row, saved);
    const result = catalogText(source, "en");
    assert.equal(result.name, "Gyeongbokgung");
    assert.equal(result.description, "수정됨");
    assert.equal(result.opening_hours, "Morning");
    assert.equal(result.closed_days, null);
    assert.equal(catalogText(source, "ja").name, "景福宮");
    assert.equal(catalogText(source, "ko").name, "경복궁");
    assert.ok(matchesQuery(source, "gyeong 서울"));
    assert.ok(matchesQuery(source, "景福宮"));
    assert.deepEqual(missingText("attraction", source, "en"), { description: "수정됨" });
});

test("중복 메뉴는 한 번만 번역하고, 저장된 값과 가격은 유지한다", async () => {
    const items = [1, 2].map(id => localizedRow("menu", { id, name: "비빔밥", price: 12000, description: null }));
    let calls = 0;
    async function translate(rows, lang, kind) {
        calls++;
        assert.equal(lang, "en");
        assert.equal(kind, "menu");
        assert.equal(rows.length, 1);
        assert.deepEqual(rows[0].source, { name: "비빔밥" });
        return new Map([[rows[0].key, { name: "Bibimbap" }]]);
    }
    await fillTranslations("menu", items, "en", translate);
    await fillTranslations("menu", items, "en", translate);
    assert.equal(calls, 1);
    assert.equal(translationRecord("menu", items[1]).menu_id, 2);
    assert.equal(catalogText(items[1], "en").name, "Bibimbap");
    assert.equal(items[1].price, 12000);
    assert.equal(catalogText(items[1], "ja").name, "비빔밥");
});
