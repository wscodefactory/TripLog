import assert from "node:assert/strict";
import test from "node:test";

test("메뉴 등록·수정과 조회에서 번역을 저장하고 가격만 바꾸면 재번역하지 않는다", async t => {
    process.env.VITE_SUPABASE_URL = "https://example.invalid";
    process.env.SUPABASE_SECRET_KEY = "test-only";
    process.env.GEMINI_API_KEY = "test-only";
    const requests = [];
    let record;
    t.mock.method(globalThis, "fetch", async (input, init) => {
        const request = new Request(input, init);
        const url = new URL(request.url);
        if (url.hostname === "example.invalid" && url.pathname === "/rest/v1/catalog_translations") {
            if (request.method === "POST") {
                assert.equal(url.searchParams.get("on_conflict"), "menu_id");
                [record] = await request.json();
                return new Response(null, { status: 201 });
            }
            return Response.json(record ? [record] : []);
        }
        assert.equal(url.hostname, "generativelanguage.googleapis.com");
        const body = await request.json();
        const [item] = JSON.parse(body.contents[0].parts[0].text);
        requests.push(item);
        const english = body.systemInstruction.parts[0].text.includes("into English");
        const response = { id: item.id, name: english ? "Noodles" : "麺", description: english ? "Hot" : "辛口" };
        return Response.json({ candidates: [{ content: { role: "model", parts: [{ text: JSON.stringify([response]) }] } }] });
    });

    const { prepareCatalogSave, catalogResponse } = await import("../server/models/catalogTranslations.js");
    const menu = { id: 77, name: "국수", price: 12000, description: null };
    const create = await prepareCatalogSave("menu", menu);
    const first = await create.finish(menu);
    assert.equal(first.translations.en.name, "Noodles");
    assert.equal(record.menu_id, 77);
    assert.equal(requests.length, 2);
    const update = await prepareCatalogSave("menu", { ...menu, price: 10000 }, menu);
    const edited = await update.finish({ ...menu, price: 10000 });
    assert.equal(edited.translations.ja.name, "麺");
    assert.equal(requests.length, 2);
    const described = { ...menu, description: "매운맛" };
    const change = await prepareCatalogSave("menu", described, menu);
    await change.finish(described);
    assert.equal(requests.length, 4);
    assert.deepEqual(requests[2], { id: 1, description: "매운맛" });
    const [result] = await catalogResponse({}, "menu", async () => [described]);
    assert.deepEqual(result.translations.en, { name: "Noodles", description: "Hot" });
    const clear = await prepareCatalogSave("menu", menu, described);
    await clear.finish(menu);
    assert.deepEqual(record.ja, { name: "麺" });
    assert.equal(requests.length, 4);
});
