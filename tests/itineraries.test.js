import { shareHash, readShared } from "../src/features/explore/sharePlan.ts";
import { lengthMeters, shorterRoute } from "../src/features/explore/optimize.ts";
import { tripEntry } from "../src/features/explore/tripJournal.ts";
import { offlinePage } from "../src/features/explore/offline.ts";
import { clock, schedule } from "../src/features/explore/schedule.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { plansFor, updatePlans } from "../src/features/history/itineraries.ts";
import { changeHistory } from "../src/features/history/searchHistory.ts";

test("방문 체크의 중복 및 삭제한 장소 재방문 처리를 검증해요",()=>{
    const key="attractions/3";
    const p=plansFor(null,[key]);
    const visit={type:"visit",key,done:true};
    const once=updatePlans(p,"main",visit);
    assert.deepEqual(updatePlans(once,"main",visit)[0].visited,[key]);
    assert.deepEqual(updatePlans(once,"main",{...visit,done:false})[0].visited,[]);
    assert.deepEqual(updatePlans(once,"main",{type:"removeStop",key})[0].visited,[]);
});

test("공유에는 코스명 날짜 순서만 포함하고 비정상 링크는 거절해요",()=>{
    const plan={name:"여행 & 도보",date:"2027-04-28",keys:["restaurants/2","attractions/1"]};
    const hash=shareHash({...plan,id:"private",visited:plan.keys});
    assert.equal(hash.includes("private"),false);
    assert.deepEqual(readShared(new URLSearchParams(hash.split("?")[1])),plan);
    for(const value of ["a0","a1.a1","constructor","a1&date=2027-02-30"])
        assert.equal(readShared(new URLSearchParams("trip="+value)),null);
});

test("추천 순서는 시작점과 방문한 구간을 유지하고 기존 거리보다 길어지지 않아요",()=>{
    const points=[0,3,1,2].map(n=>({key:"attractions/"+(n+1),latitude:37,longitude:127+n*.01}));
    const next=shorterRoute(points,[]);
    assert.ok(lengthMeters(next)<lengthMeters(points));
    assert.deepEqual(next.map(p=>p.key),[1,2,3,4].map(n=>"attractions/"+n));
    assert.deepEqual(shorterRoute(points,[points[1].key]).slice(0,2),points.slice(0,2));
    const original=plansFor(null,points.map(p=>p.key));
    const change={type:"order",before:original[0].keys,keys:next.map(p=>p.key)};
    assert.deepEqual(updatePlans(original,"main",change)[0].keys,change.keys);
    const modified=updatePlans(original,"main",{type:"removeStop",key:points[1].key});
    assert.deepEqual(updatePlans(modified,"main",change),modified);
});

test("기록 초안은 방문 순서와 좌표를 보존하고 미방문 장소를 제외해요",()=>{
    const pts=["a","b","c"].map((key,i)=>({key,name:key,latitude:37,longitude:127+i}));
    const plan={name:"제주",date:"2027-02-02",visited:["c","a"]};
    const entry=tripEntry(plan,pts,"2027-02-04","기본");
    assert.equal(entry.date,plan.date);
    assert.equal(entry.note,"c → a");
    assert.equal(entry.walk_points[0].lng,129);
    assert.equal(tripEntry(plan,pts.slice(1),"",""),null);
    assert.equal(tripEntry({},pts,"",""),null);
});

test("오프라인 파일에는 외부 리소스나 실행되는 사용자 HTML이 없어요",()=>{
    const file=offlinePage("ko","여행 <script>","2027-01-01","저장본",[{name:"<img src=x>",time:"09:00",notes:["A & B"]}]);
    assert.doesNotMatch(file,/<(script|img)|https?:/);
    assert.match(file,/09:00/);
    assert.match(file,/A &amp; B/);
    assert.match(file,/default-src 'none'/);
});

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
