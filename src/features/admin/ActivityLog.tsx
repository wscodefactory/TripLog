import {useEffect,useState} from "react";
import {auth} from "../auth/useAdminSession";

const targets:Record<string,string>={attractions:"관광지",restaurants:"맛집",restaurant_menus:"메뉴",place_reports:"오류 신고"};
const verbs:Record<string,string>={INSERT:"등록",UPDATE:"수정",DELETE:"삭제",RESOLVE:"신고 처리",ARCHIVE:"휴지통 이동",RESTORE:"복구"};
const fields:Record<string,string>={name:"이름",address:"주소",phone:"전화번호",description:"소개",category:"종류",
    latitude:"위도",longitude:"경도",
    food_category:"음식 종류",region:"지역",opening_hours:"운영시간",closed_days:"휴무일",business_hours:"영업시간",
    image_url:"대표 사진",image_urls:"사진",price:"가격",resolved:"처리 여부",deleted_at:"삭제 일시",restaurant_id:"맛집 ID"};
type EventRow={id:number;happened_at:string;actor:string|null;resource:string;item:string;label:string;
    action:string;changes:Record<string,[unknown,unknown]>};
function show(value:unknown) {
    if(value==null)return "—";
    if(typeof value==="boolean")return value?"예":"아니요";
    return typeof value==="object"?JSON.stringify(value):String(value);
}

export default function ActivityLog(){
    const [open,setOpen]=useState(false);
    const [filter,setFilter]=useState("");
    const [page,setPage]=useState(0);
    const [revision,reload]=useState(0);
    const [rows,setRows]=useState<EventRow[]>([]);
    const [status,setStatus]=useState("");
    useEffect(()=>{
        if(!open)return;
        const controller=new AbortController();
        async function load(){
            setStatus("불러오는 중…");
            let request=auth.from("admin_activity").select("id,happened_at,actor,resource,item,label,action,changes");
            if(filter)request=request.eq("resource",filter);
            const {data,error}=await request.order("id",{ascending:false}).range(page*20,page*20+20).abortSignal(controller.signal);
            if(controller.signal.aborted)return;
            setRows(data ?? []);
            setStatus(error?"이력을 가져오지 못했어요.":!data?.length?"표시할 이력이 없어요.":"");
        }
        void load();
        return ()=>controller.abort();
    },[open,filter,page,revision]);
    return <details className="trip-tool admin-tools" onToggle={e=>setOpen(e.currentTarget.open)}>
        <summary>관리자 활동 및 변경 이력</summary>
        <div className="trip-row">
            <select aria-label="이력 구분" value={filter} onChange={e=>{setFilter(e.target.value);setPage(0);}}>
                <option value="">전체</option>
                {Object.entries(targets).map(([v,name])=><option key={v} value={v}>{name}</option>)}
            </select>
            <button onClick={()=>{setPage(0);reload(n=>n+1);}}>새로고침</button>
            <button disabled={!page} onClick={()=>setPage(page-1)}>이전</button>
            <span>{page+1}쪽</span>
            <button disabled={rows.length<=20} onClick={()=>setPage(page+1)}>다음</button>
        </div>
        {status ? <p role="status">{status}</p> : <div className="admin-scroll">{rows.slice(0,20).map(row=><article key={row.id}>
            <small>{new Date(row.happened_at).toLocaleString("ko-KR")} · {row.actor?"관리자 "+row.actor.slice(0,8):"시스템"}</small>
            <details>
                <summary>{targets[row.resource]} · {verbs[row.action]} · {row.label} #{row.item}</summary>
                {Object.entries(row.changes).map(([field,[a,b]])=><p key={field}>
                    <b>{fields[field] ?? field}</b> · {show(a)} → {show(b)}
                </p>)}
            </details>
        </article>)}</div>}
    </details>;
}
