import {test} from "node:test";
import assert from "node:assert/strict";
import {recommend} from "../src/features/explore/recommend.ts";

const item=(id,region,category)=>({kind:"attractions",id,region,category,review_count:0});
const places=[item(1,"서울","공원"),item(2,"대전","박물관"),item(3,"서울","공원"),item(4,"대전","박물관"),item(5,"여수","해변")];
const keys=(...ids)=>new Set(ids.map(id=>"attractions/"+id));
test("방문·저장과 조회를 구분하고 이미 본 장소나 무관한 곳은 추천하지 않아요",()=>{
    const result=recommend(places,keys(2),keys(1),keys(1));
    assert.deepEqual(result.map(x=>x.place.id),[3,4]);
    assert.equal(result[0].region,"서울");
    assert.equal(result[0].category,"공원");
    assert.equal(recommend(places,keys(2),keys(),keys(1))[0].place.id,4);
});
test("관심 정보가 없는 계정은 추천을 표시하지 않고 동종 추천은 최대 네 곳이에요",()=>{
    assert.deepEqual(recommend(places,keys(),keys(),keys()),[]);
    assert.equal(recommend(Array.from({length:10},(_,i)=>item(i,"서울","공원")),keys(0),keys(),keys()).length,4);
});
