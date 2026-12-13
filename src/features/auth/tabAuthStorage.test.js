import assert from "node:assert/strict";
import test from "node:test";
import { createTabAuthStorage } from "./tabAuthStorage.ts";

const url = "https://triplog-test.supabase.co";
const key = "sb-triplog-test-auth-token";

function tabStorage() {
    const items = new Map();
    return {
        getItem: name => items.get(name) ?? null,
        setItem: (name, value) => items.set(name, value),
        removeItem: name => items.delete(name),
    };
}

test("같은 프로젝트의 회원 탭과 비회원 탭은 인증 알림 채널을 공유하지 않는다", () => {
    const member = createTabAuthStorage(url, tabStorage());
    const guest = createTabAuthStorage(url, tabStorage());
    assert.notEqual(member.storageKey, guest.storageKey);
    member.storage.setItem(member.storageKey, "signed-in");
    assert.equal(guest.storage.getItem(guest.storageKey), null);
    guest.storage.removeItem(guest.storageKey);
    assert.equal(member.storage.getItem(member.storageKey), "signed-in");
});

test("기존 세션과 닉네임 수정은 새로고침 후 유지되고 로그아웃은 같은 키를 지운다", () => {
    const tab = tabStorage();
    tab.setItem(key, "previous-session");
    const first = createTabAuthStorage(url, tab);
    assert.equal(first.storage.getItem(first.storageKey), "previous-session");
    first.storage.setItem(first.storageKey, "updated-session");
    first.storage.setItem(first.storageKey + "-code-verifier", "verifier");

    const reload = createTabAuthStorage(url, tab);
    assert.notEqual(reload.storageKey, first.storageKey);
    assert.equal(reload.storage.getItem(reload.storageKey), "updated-session");
    assert.equal(reload.storage.getItem(reload.storageKey + "-code-verifier"), "verifier");
    reload.storage.removeItem(reload.storageKey);
    assert.equal(tab.getItem(key), null);
});
