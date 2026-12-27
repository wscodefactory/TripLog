import { clock, schedule } from "../src/features/explore/schedule.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { plansFor, updatePlans } from "../src/features/history/itineraries.ts";
import { changeHistory } from "../src/features/history/searchHistory.ts";

test("일정에 체류, 구간 이동시간과 날짜 변경을 반영해요", () => {
    const a = {key:"a",latitude:37,longitude:127};
    const b = {...a,key:"b",latitude:37.01};
    const rows = schedule({start:"23:45",stay:{a:20},travel:{"a>b":10}},[a,b]);
    assert.equal(clock(rows[1].arrival),"+1d 00:15");
    assert.equal(clock(rows[1].end),"+1d 01:15");
    assert.equal(schedule({},[b,a])[1].travel,15);
});

test("기본 코스를 유지하고 별도 여행을 편집한 뒤 삭제해요", () => {
    const first = {course_keys:["attractions/1"], itineraries:null};
    const plan = {id:"a", name:"서울", date:"2027-01-02", keys:[]};
    const add = changeHistory(first,{type:"plan",id:"main",action:{type:"create",plan}});
    const next = changeHistory(add,{type:"plan",id:"a",action:{type:"addStop",key:"restaurants/2"}});
    const plans = plansFor(next.itineraries,next.course_keys);
    assert.deepEqual(plans[1].keys,["restaurants/2"]);
    assert.deepEqual(plans[0].keys,first.course_keys);
    assert.equal(updatePlans(plans,"a",{type:"rename",name:"여행",date:""})[1].name,"여행");
    assert.deepEqual(updatePlans(plans,"a",{type:"delete"}),[plans[0]]);
});
