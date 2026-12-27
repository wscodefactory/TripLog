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
