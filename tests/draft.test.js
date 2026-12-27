import { test } from "node:test";
import assert from "node:assert/strict";
import { mergeDrafts } from "../src/features/journal/draft.ts";
test("복구할 때 같은 초안의 최신 버전만 남기고 다른 초안은 유지해요",()=>{
    const a={id:"a",changed_at:"2026-01-01",body:{id:"new",title:"제주",note:"",date:""}};
    const b={...a,id:"b"};
    const next={...a,changed_at:"2026-02-01"};
    assert.deepEqual(mergeDrafts([next],[a,b,null]),[next,b]);
});
