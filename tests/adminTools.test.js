import {archivePlace} from "../server/models/updatePlace.js";
import {missingInfo} from "../src/features/admin/quality.ts";
import {requireAdmin} from "../server/controllers/adminController.js";
import {test} from "node:test";
import assert from "node:assert/strict";
import {header,previewBatch} from "../src/features/admin/batch.ts";
const catalog={attractions:[],restaurants:[{id:3,name:"기존",address:"서울",phone:"02",description:"소개",food_category:"한식",image_url:"photo"}]};
const preview=rows=>previewBatch(header+"\n"+rows,catalog);

test("관리자 통계는 검증된 관리자만 조회하고 응답을 캐시하지 않아요",async()=>{
    for(const [token,id,expected] of [[null,null,401],["t",null,401],["t","other",403],["t","admin",200]]){
        const gate=requireAdmin({getUser:async()=>({data:{user:id ? {id}:null}})},"admin");
        let status=0;
        const res={set:(k,v)=>assert.match(v,/no-store/),status(code){status=code;return this;},json(){}};
        await gate({get:()=>token && "Bearer "+token},res,()=>{status=200;});
        assert.equal(status,expected);
    }
});

test("누락 점검은 추가 사진과 실제 영업일, 휴무 규칙만 등록된 경우를 구분해요",()=>{
    const list=missingInfo({
        attractions:[{id:1,image_url:"/favicon.svg",opening_hours:"09:00~16:00"},{id:2,image_urls:["a"],opening_hours:"상시"}],
        restaurants:[{id:3,image_url:"a",business_hours:{closures:[],mon:{closed:true}}},
            {id:4,business_hours:{tue:{closed:false,open:"00:00",close:"24:00"}}}],
    });
    assert.deepEqual(list.map(r=>[r.id,r.photo,r.hours]),[[1,true,false],[3,false,true],[4,true,false]]);
});

test("삭제는 대상 ID의 활성 장소만 보관하고 사진 정리나 영구 삭제를 호출하지 않아요",async()=>{
    for(const table of ["attractions","restaurants"]){
        const events=[];
        const client={from(name){events.push(name);return this;},update(fields){
            assert.deepEqual(Object.keys(fields),["deleted_at"]);
            assert.ok(Number.isFinite(Date.parse(fields.deleted_at)));return this;
        },eq(k,v){events.push([k,v]);return this;},is(k,v){events.push([k,v]);return this;},
        select(col){events.push(col);return this;},maybeSingle(){return {id:123};}};
        assert.deepEqual(await archivePlace(client,table,123),{id:123});
        assert.deepEqual(events,[table,["id",123],["deleted_at",null],"id"]);
    }
});

test("일괄 등록의 따옴표, 줄바꿈과 기존 값 보존",()=>{
    const [a,b]=preview('관광지,,공원,공원·정원,"서울, 중구",서울,,"봄\n꽃"\r\n맛집,3,수정,,,,,');
    assert.equal(a.error+b.error,"");
    assert.equal(a.body.description,"봄\n꽃");
    assert.equal(a.body.address,"서울, 중구");
    assert.deepEqual(b.body,{name:"수정",phone:"02",address:"서울",description:"소개",food_category:"한식"});
    assert.equal(b.path,"/api/restaurants/3");
});
test("없는 ID와 중복 장소, 잘못된 종류는 미리보기에서 차단",()=>{
    for (const s of ["관광지,3,수정,공원·정원,,,,","맛집,,기존,한식,서울,,,","맛집,,신규,잘못됨,,,,"])
        assert.ok(preview(s)[0].error);
    assert.throws(()=>preview('"미완료'));
    assert.ok(preview("맛집,3,가,,,,,\n맛집,3,나,,,,,")[1].error);
});
