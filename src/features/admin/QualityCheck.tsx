import {useState} from "react";
import {loadCatalog} from "./batch";
import {missingInfo} from "./quality";
import type {PlaceCategory} from "../../components/place/PlaceCategorySelector";

export default function QualityCheck({edit}:{edit:(kind:PlaceCategory,id:number)=>void}){
    const [rows,setRows]=useState<ReturnType<typeof missingInfo>>([]);
    const [message,setMessage]=useState("");
    const [query,setQuery]=useState("");
    const [filter,setFilter]=useState("");
    const [kind,setKind]=useState("");
    const [max,setMax]=useState(30);
    async function scan(){
        setMessage("목록 확인 중…");setMax(30);
        try{setRows(missingInfo(await loadCatalog()));setMessage("");}
        catch{setMessage("장소 목록을 가져오지 못했어요.");}
    }
    const matches=rows.filter(row=>(!filter || (filter==="photo" ? row.photo : row.hours)) &&
        (!kind || row.kind===kind) && (row.name+" "+(row.region ?? "")+" "+row.id).toLowerCase().includes(query.trim().toLowerCase()));
    return <details className="trip-tool admin-tools" onToggle={e=>{if(e.currentTarget.open)void scan();}}>
        <summary>사진·운영시간 누락 점검</summary>
        <p>사진 주소가 없거나, 관광지 운영시간 또는 맛집의 영업 요일이 등록되지 않은 장소를 찾아요. 사진 링크의 접속 여부는 검사하지 않아요.</p>
        <div className="trip-row">
            <select aria-label="누락 항목" value={filter} onChange={e=>setFilter(e.target.value)}>
                <option value="">모든 누락 · {rows.length}</option>
                <option value="photo">사진 · {rows.filter(r=>r.photo).length}</option>
                <option value="hours">운영시간 · {rows.filter(r=>r.hours).length}</option>
            </select>
            <select aria-label="점검 장소 구분" value={kind} onChange={e=>setKind(e.target.value)}>
                <option value="">전체 장소</option><option value="attractions">관광지</option><option value="restaurants">맛집</option>
            </select>
            <input type="search" aria-label="누락 장소 찾기" placeholder="이름, 지역, ID" value={query} onChange={e=>setQuery(e.target.value)}/>
            <button onClick={scan}>다시 점검</button>
        </div>
        <p role="status">{message || "조회 결과 "+matches.length+"곳"}</p>
        {!message && <div className="admin-scroll">{matches.slice(0,max).map(r=><article key={r.kind+r.id}>
            <div className="trip-row">
                <strong>{r.kind==="restaurants"?"맛집":"관광지"} #{r.id} · {r.name} {r.region && "("+r.region+")"}</strong>
                <span>{[r.photo && "사진",r.hours && "운영시간"].filter(Boolean).join(" · ")} 누락</span>
                <button onClick={()=>edit(r.kind,r.id)}>수정하기</button>
            </div>
        </article>)}
        {max<matches.length && <button onClick={()=>setMax(max+30)}>더 보기</button>}</div>}
    </details>;
}
