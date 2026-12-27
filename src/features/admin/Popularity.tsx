import {useState} from "react";
import {useAdminSession} from "../auth/useAdminSession";

type Rank = {metric:string;key:string|null;label:string;n:number};
const metrics={views:"최근 본 장소",favorites:"즐겨찾기",terms:"인기 검색어"};

export default function Popularity(){
    const {token}=useAdminSession();
    const [rows,setRows]=useState<Rank[]>([]);
    const [message,setMessage]=useState("");
    async function load(){
        setMessage("집계 중…");
        try{
            const res=await fetch("/api/admin/popularity",{headers:{Authorization:"Bearer "+token},cache:"no-store"});
            if(!res.ok) throw Error();
            setRows(await res.json());
            setMessage("");
        }catch{setMessage("통계를 불러오지 못했어요. 다시 시도해 주세요.");}
    }
    return <details className="trip-tool admin-tools" onToggle={e=>{if(e.currentTarget.open)void load();}}>
        <summary>인기 장소·검색어 통계</summary>
        <p>현재 계정별 최근 본 장소 8곳, 즐겨찾기, 최근 검색어 5개를 기준으로 회원 수 상위 10개를 표시해요. 검색어는 3명 이상일 때만 공개해요.</p>
        <button onClick={load}>새로고침</button>
        {message ? <p role="status">{message}</p> : <div className="admin-stats">
            {Object.entries(metrics).map(([key,label])=>{
                const list=rows.filter(r=>r.metric===key);
                return <section key={key}>
                    <h3>{label}</h3>
                    {!list.length && <small>집계된 항목이 없어요.</small>}
                    {list.map((r,i)=><article key={r.key ?? r.label}>
                        {i+1}. {r.key ? <a href={"#detail/"+r.key}>{r.label}</a>:r.label}
                        <div className="trip-row"><meter min={0} max={list[0].n} value={r.n} aria-label={r.label}/><b>{r.n}명</b></div>
                    </article>)}
                </section>;
            })}
        </div>}
    </details>;
}
