import {useState} from "react";
import {auth} from "../auth/useAdminSession";
import type {PlaceCategory} from "../../components/place/PlaceCategorySelector";

type Archive={id:number;name:string;address:string|null;deleted_at:string};
async function archived(table:PlaceCategory){
    const rows:Archive[]=[];
    for(let page=0;;page++){
        const {data,error}=await auth.from(table).select("id,name,address,deleted_at").not("deleted_at","is",null)
            .order("deleted_at",{ascending:false}).order("id").range(page*100,page*100+99);
        if(error)throw error;
        rows.push(...data);
        if(data.length<100) return rows.map(row=>({...row,table}));
    }
}
type Row=Awaited<ReturnType<typeof archived>>[number];

export default function Trash(){
    const [items,setItems]=useState<Row[]>([]);
    const [message,setMessage]=useState("");
    const [busy,setBusy]=useState(false);
    const [query,setQuery]=useState("");
    const [changed,setChanged]=useState(false);
    async function refresh(){
        if(busy)return;
        setBusy(true);setMessage("확인 중…");
        try{
            const groups=await Promise.all([archived("attractions"),archived("restaurants")]);
            const rows=groups.flat().sort((a,b)=>b.deleted_at.localeCompare(a.deleted_at));
            setItems(rows);setMessage(rows.length?"":"휴지통이 비어 있어요.");
        }catch{setMessage("휴지통을 불러오지 못했어요.");}
        finally{setBusy(false);}
    }
    async function restore(row:Row){
        if(busy || !confirm("‘"+row.name+"’ 장소를 공개 목록에 복구할까요?"))return;
        setBusy(true);
        try{
            const {data,error}=await auth.from(row.table).update({deleted_at:null}).eq("id",row.id)
                .eq("deleted_at",row.deleted_at).select("id").maybeSingle();
            if(error || !data)throw Error();
            setItems(prev=>prev.filter(p=>p.table!==row.table || p.id!==row.id));
            setChanged(true);
            setMessage(row.name+" 복구 완료. 편집 목록에 반영하려면 작성 중인 내용을 저장한 후 새로고침하세요.");
        }catch{setMessage("복구하지 못했어요. 휴지통을 다시 확인해 주세요.");}
        finally{setBusy(false);}
    }
    return <details className="trip-tool admin-tools" onToggle={e=>{if(e.currentTarget.open)void refresh();}}>
        <summary>삭제한 장소 복구 · 휴지통</summary>
        <p>휴지통으로 옮긴 관광지와 맛집은 공개 목록에서 숨겨져요. 복구하면 같은 ID로 사진, 메뉴, 리뷰가 다시 표시돼요.</p>
        <div className="trip-row">
            <input type="search" placeholder="이름 또는 주소" aria-label="휴지통 검색" value={query} onChange={e=>setQuery(e.target.value)}/>
            <button disabled={busy} onClick={refresh}>휴지통 다시 확인</button>
            {changed && <button onClick={()=>location.reload()}>목록 새로고침</button>}
        </div>
        <p role="status">{message}</p>
        <div className="admin-scroll">
            {items.filter(r=>(r.name+" "+(r.address ?? "")).toLowerCase().includes(query.trim().toLowerCase())).map(r=>
                <article key={r.table+r.id}>
                    <small>{new Date(r.deleted_at).toLocaleString("ko-KR")} · {r.table==="restaurants"?"맛집":"관광지"} #{r.id}</small>
                    <div className="trip-row"><strong>{r.name} · {r.address}</strong>
                        <button disabled={busy} onClick={()=>restore(r)}>복구</button>
                    </div>
                </article>)}
        </div>
    </details>;
}
