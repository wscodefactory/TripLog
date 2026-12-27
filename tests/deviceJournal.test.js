import { test } from "node:test";
import assert from "node:assert/strict";
import { importPayload, remainingEntries } from "../src/features/journal/deviceJournal.ts";

const guest = { id: "a", title: "서울 산책", date: "2026-12-19", note: "경복궁",
    budget:12000, costs:[0,1000,0,0], photos:["sample"], walk_points:[{lat:37,lng:127,name:"시작"}],
    gps_track:[{lat:37,lng:127,timestamp:1000}] };

test("가져오기 요청은 경비와 사진, 두 경로를 보존하고 계정 정보는 포함하지 않아요", () => {
    const payload = importPayload({...guest,user_id:"ignored",guest_source_id:"other"});
    const {id,...fields} = guest;
    assert.deepEqual(payload, {...fields,guest_source_id:id});
    assert.equal(guest.id,"a");
});

test("예산을 0원으로 지정하거나 해제한 경우를 구분해요",()=>{
    assert.equal(importPayload({...guest,budget:0}).budget,0);
    assert.equal(importPayload({...guest,budget:null}).budget,null);
});

test("일부만 복사한 뒤 재시도하면 남은 기록만 표시하고 같은 제목도 ID가 다르면 유지해요", () => {
    const rows = [guest, {...guest,id:"b"}, {...guest,id:"b"}];
    assert.deepEqual(remainingEntries(rows,[null,"a"]).map(e=>e.id), ["b"]);
    assert.deepEqual(remainingEntries(rows,["a","b"]),[]);
    assert.equal(rows.length,3);
});
