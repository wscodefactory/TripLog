import assert from "node:assert/strict";
import test from "node:test";

test("문의 메뉴는 명시적으로 요청한 경우에만 포함하고 무료 메뉴는 항상 표시한다", async t => {
    process.env.VITE_SUPABASE_URL = "https://example.invalid";
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY = "test-only";
    process.env.SUPABASE_SECRET_KEY = "test-only";
    const rows = [null, 0, 9000].map((price, i) => ({ id: i + 1, price, name: "메뉴" + i }));
    t.mock.method(globalThis, "fetch", async input => {
        const url = new URL(typeof input === "string" ? input : input.url);
        assert.equal(url.hostname, "example.invalid");
        return Response.json(url.pathname.endsWith("/restaurant_menus") ? rows : []);
    });
    const { getRestaurantMenu, saveRestaurantMenu } = await import("../server/controllers/restaurantController.js");
    const params = { id: "1" };
    const res = { json: data => data, status: code => ({ json: () => code }) };
    for (const [query, expected] of [[{}, [0, 9000]], [{ includeInquiry: "1" }, [null, 0, 9000]]]) {
        const result = await getRestaurantMenu({ params, query }, res);
        assert.deepEqual(result.map(item => item.price), expected);
    }
    for (const body of [{ price: null }, { price: -1 }, { priceOnRequest: true, price: 0 }, {}]) {
        const req = { params, get: () => "Bearer test", body: { name: "메뉴", ...body } };
        assert.equal(await saveRestaurantMenu(req, res), 400);
    }
});
