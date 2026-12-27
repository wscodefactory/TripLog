import {attractionCategories} from "../../../shared/attractionCategories.js";
import {restaurantCategories} from "../../../shared/restaurantCategories.js";

export const header = "구분,ID,이름,종류,주소,지역,전화번호,소개";
export type CatalogRow = {
    id:number; name:string; address:string|null; region:string|null; category?:string|null; food_category?:string|null;
    phone:string|null; description:string|null; image_urls?:string[]; image_url?:string|null; opening_hours?:string|null;
    business_hours?:Record<string,unknown>|null;
};
export type Catalog = { attractions:CatalogRow[]; restaurants:CatalogRow[] };

export async function loadCatalog():Promise<Catalog> {
    const [attractions,restaurants]=await Promise.all(["places","restaurants"].map(async path=>{
        const response=await fetch("/api/"+path,{cache:"no-store"});
        if(!response.ok) throw Error("장소 목록을 가져오지 못했어요.");
        return response.json();
    }));
    return {attractions,restaurants};
}

function parseCsv(text:string) {
    const rows:string[][]=[];
    let row:string[]=[], cell="", quoted=false, closed=false;
    text=text.replace(/^\uFEFF/,"").replace(/\r\n?/g,"\n")+"\n";
    for(let i=0;i<text.length;i++){
        const c=text[i];
        if(quoted) {
            if(c!=='"') cell+=c;
            else if(text[i+1]==='"'){cell+='"';i++;}
            else {quoted=false;closed=true;}
        } else if(c==="," || c==="\n"){
            row.push(cell.trim());
            cell="";closed=false;
            if(c==="\n") { if(row.some(Boolean)) rows.push(row);row=[]; }
        } else if(c==='"' && !cell && !closed) quoted=true;
        else if(closed || c==='"') throw Error("따옴표 위치를 확인해 주세요.");
        else cell+=c;
    }
    if(quoted) throw Error("닫히지 않은 따옴표가 있어요.");
    if(rows.shift()?.join(",")!==header) throw Error("양식의 첫 줄과 열 순서를 유지해 주세요.");
    if(!rows.length || rows.length>100) throw Error("한 번에 1~100개 장소를 입력해 주세요.");
    return rows;
}

export function previewBatch(text:string, catalog:Catalog){
    const seen=new Set<string>();
    const identities=new Set<string>();
    return parseCsv(text).map((fields,i)=>{
        const [kind,id,title,group,addr,area,tel,intro]=fields;
        const food=kind==="맛집";
        const table=food ? catalog.restaurants : catalog.attractions;
        const old=id ? table.find(p=>String(p.id)===id) : undefined;
        const name=title || old?.name || "";
        const category=group || (food ? old?.food_category : old?.category) || "";
        const address=addr || old?.address || null;
        const identity=JSON.stringify([kind,name,address]);
        let error="";
        if(fields.length!==8 || (!food && kind!=="관광지")) error="구분 또는 열 개수를 확인하세요.";
        else if(id && !old) error="해당 구분에서 ID를 찾을 수 없어요.";
        else if(id && seen.has(kind+id)) error="같은 ID를 두 번 수정할 수 없어요.";
        else if(!name || !(food ? restaurantCategories : attractionCategories).includes(category)) error="이름과 종류를 확인하세요.";
        else if(identities.has(identity) || table.some(p=>p!==old && p.name===name && (p.address || null)===address)) error="같은 이름과 주소가 있어요.";
        if(id) seen.add(kind+id);
        identities.add(identity);
        const body={
            name,address,phone:tel || old?.phone || null,description:intro || old?.description || null,
            ...(area ? {region:area} : {}),[food ? "food_category" : "category"]:category,
        };
        const changes=Object.entries(body).filter(([key,value])=>value!==((old as Record<string,unknown>)?.[key] ?? null));
        if(!error && !changes.length) error="변경할 항목이 없어요.";
        return {line:i+2,kind,id,name,old,body,error,changes,path:"/api/"+(food?"restaurants":"places")+(id?"/"+id:"")};
    });
}
