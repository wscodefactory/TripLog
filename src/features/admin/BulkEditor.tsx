import {useState} from "react";
import {attractionCategories} from "../../../shared/attractionCategories.js";
import {restaurantCategories} from "../../../shared/restaurantCategories.js";
import {useAdminSession} from "../auth/useAdminSession";
import {header,loadCatalog,previewBatch} from "./batch";

type Preview=ReturnType<typeof previewBatch>;
const labels:Record<string,string>={name:"이름",address:"주소",phone:"전화번호",description:"소개",region:"지역",category:"종류",food_category:"종류"};

export default function Batch(){
    const {token,isAdmin}=useAdminSession();
    const [text,setText]=useState(header+"\n");
    const [rows,setRows]=useState<Preview>([]);
    const [busy,setBusy]=useState(false);
    const [message,setMessage]=useState("");
    const [results,setResults]=useState<Record<number,string>>({});
    function reset(next:string){setText(next);setRows([]);setMessage("");setResults({});}
    async function preview(){
        setBusy(true);setMessage("");setRows([]);setResults({});
        try{setRows(previewBatch(text,await loadCatalog()));}
        catch(e){setMessage(e instanceof Error ? e.message : "파일을 읽지 못했어요.");}
        finally{setBusy(false);}
    }
    async function run(){
        if(!isAdmin || busy || !rows.length || rows.some(r=>r.error) ||
            !confirm(rows.length+"건을 순서대로 저장할까요? 이미 저장된 행은 자동으로 취소되지 않아요.")) return;
        setBusy(true);
        let count=0;
        try{
            const current=previewBatch(text,await loadCatalog());
            if (current.some((r,i)=>r.error || JSON.stringify(r.body)!==JSON.stringify(rows[i].body) ||
                JSON.stringify(r.old)!==JSON.stringify(rows[i].old))) {
                setMessage("목록이 바뀌었어요. 미리보기를 다시 확인해 주세요.");return;
            }
            for(const r of rows){
                setMessage(r.line+"행 저장 중…");
                const res=await fetch(r.path,{method:r.id?"PUT":"POST",headers:{
                    Authorization:"Bearer "+token,"Content-Type":"application/json",
                },body:JSON.stringify(r.body)});
                const data=await res.json();
                if(!res.ok) {
                    setResults(prev=>({...prev,[r.line]:data.message || "저장 실패"}));
                    break;
                }
                count++;
                setResults(prev=>({...prev,[r.line]:"완료 #"+(data.id ?? r.id)}));
            }
            setMessage(count+" / "+rows.length+"건 저장 완료. "+(count<rows.length?"실패한 행에서 중단했어요. 남은 행만 다시 확인하세요.":"목록을 새로고침하면 반영돼요."));
        } catch { setMessage(count+"건 완료 후 연결이 끊겼어요. 재시도 전에 저장 결과를 확인하세요."); }
        finally{setBusy(false);}
    }
    return <details className="trip-tool admin-tools">
        <summary>관광지·맛집 일괄 등록 및 수정</summary>
        <p>구분은 관광지 또는 맛집으로 입력하세요. 등록은 ID를 비우고, 수정은 기존 ID를 입력하세요. 빈 항목은 기존 값을 유지해요. 사진과 시간은 개별 편집에서 관리해요.</p>
        <small>관광지 종류 · {attractionCategories.join(", ")}<br/>맛집 종류 · {restaurantCategories.join(", ")}</small>
        <div className="trip-row">
            <a className="pill" download="TripLog.csv" href={"data:text/csv;charset=utf-8,"+encodeURIComponent("\uFEFF"+header+"\r\n")}>CSV 양식 다운로드</a>
            <input type="file" aria-label="UTF-8 CSV 선택" accept=".csv,text/csv" disabled={busy} onChange={async e=>{
                const file=e.target.files?.[0];e.target.value="";if(!file)return;
                reset("");setBusy(true);
                try{if(file.size>1000000) throw Error();reset(await file.text());}
                catch{setMessage("1MB 이하 UTF-8 CSV를 선택해 주세요.");}
                finally{setBusy(false);}
            }}/>
        </div>
        <textarea aria-label="일괄 편집 CSV" rows={5} maxLength={1000000} value={text} onChange={e=>reset(e.target.value)} disabled={busy}/>
        <div className="trip-row">
            <button disabled={busy} onClick={preview}>미리보기</button>
            <button disabled={busy || !isAdmin || !rows.length || rows.some(r=>r.error) || !!Object.keys(results).length} onClick={run}>검토한 {rows.length}건 저장</button>
            {!busy && Object.keys(results).length>0 && <button onClick={()=>location.reload()}>목록 새로고침</button>}
        </div>
        <p role="status">{message}</p>
        <div className="admin-scroll">{rows.map(r=><article key={r.line}>
            <strong>{r.line}행 · {r.kind} {r.id?"수정 #"+r.id:"등록"} · {r.name}</strong>
            {r.error ? <p role="alert">{r.error}</p> : r.changes.map(([k,v])=><div key={k}>{labels[k]} · {String(r.old?.[k as keyof typeof r.old] ?? "—")} → {v}</div>)}
            <b>{results[r.line]}</b>
        </article>)}</div>
    </details>;
}
