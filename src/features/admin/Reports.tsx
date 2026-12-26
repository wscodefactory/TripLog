import {useEffect, useState} from "react";
import {auth} from "../auth/useAdminSession";

type Item = {id:string; kind:string; place_id:number; message:string; created_at:string};

export default function Reports() {
    const [rows,setRows] = useState<Item[]>([]);
    const [failed,setFailed] = useState(false);
    const [revision,refresh] = useState(0);
    useEffect(() => {
        let active = true;
        void auth.from("place_reports").select("id,kind,place_id,message,created_at")
            .eq("resolved",false).order("created_at").limit(100).then(({data,error}) => {
                if (!active) return;
                setRows(data ?? []);
                setFailed(!!error);
            });
        return () => {active=false;};
    }, [revision]);
    return <details className="trip-tool">
        <summary>미처리 장소 신고 · {rows.length}</summary>
        <button onClick={() => refresh(v => v+1)}>새로고침</button>
        {failed && <p role="alert">신고를 처리하지 못했어요.</p>}
        {rows.map(r => <article key={r.id}>
            <a className="pill" href={"#detail/"+r.kind+"/"+r.place_id}>
                {r.kind === "restaurants" ? "맛집" : "관광지"} #{r.place_id} · {new Date(r.created_at).toLocaleString("ko")}
            </a>
            <p>{r.message}</p>
            <button onClick={async () => {
                const {error} = await auth.from("place_reports").update({resolved:true}).eq("id",r.id).select("id").single();
                if (error) setFailed(true);
                else refresh(v => v+1);
            }}>처리 완료</button>
        </article>)}
    </details>;
}
