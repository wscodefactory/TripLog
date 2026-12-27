import type {Catalog,CatalogRow} from "./batch.ts";

function hasHours(place:CatalogRow,food:boolean) {
    if (!food) return !!place.opening_hours?.trim() && !/^(미등록|미기재|미정|정보 없음|-)$/.test(place.opening_hours.trim());
    return ["mon","tue","wed","thu","fri","sat","sun"].some(key=>{
        const day=place.business_hours?.[key] as {closed?:boolean;open?:string;close?:string}|undefined;
        return day?.closed===false && day.open && day.close;
    });
}

export function missingInfo(catalog:Catalog){
    return (["attractions","restaurants"] as const).flatMap(kind=>catalog[kind].flatMap(place=>{
        const photo=![place.image_url,...(place.image_urls ?? [])].some(url=>
            url?.trim() && !/(^|\/)(favicon|triplog-mark)\.svg($|[?#])/i.test(url.trim()));
        const hours=!hasHours(place,kind==="restaurants");
        return photo || hours ? [{id:place.id,kind,name:place.name,region:place.region,photo,hours}] : [];
    }));
}
