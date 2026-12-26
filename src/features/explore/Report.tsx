import {useState} from "react";
import {useLanguage} from "../../i18n/useLanguage";
import {auth} from "../auth/useAdminSession";
import type {Place} from "./catalog";

export default function Report({place,signedIn}: {place: Place; signedIn:boolean}) {
    const {t} = useLanguage();
    const [status,setStatus] = useState<"saving"|"reportDone"|"reportError"|"reportDuplicate"|null>(null);
    return <details className="trip-tool">
        <summary>{t("reportPlace")}</summary>
        {!signedIn ? <a className="pill" href="#account">{t("signIn")}</a> :
            <form onSubmit={async e => {
                e.preventDefault();
                const message = String(new FormData(e.currentTarget).get("report") ?? "").trim();
                if (!message || status === "saving") return;
                setStatus("saving");
                try {
                    const {error} = await auth.from("place_reports").insert({place_id: place.id,kind: place.kind,message});
                    setStatus(!error ? "reportDone" : error.code === "23505" ? "reportDuplicate" : "reportError");
                } catch { setStatus("reportError"); }
            }}>
                <p><label>{t("reportHint")}
                    <textarea required maxLength={500} name="report" style={{width:"100%"}} rows={3}/>
                </label></p>
                <button disabled={status === "saving" || status === "reportDone"}>{t("reportPlace")}</button>
                {status && <p role="status">{t(status)}</p>}
            </form>}
    </details>;
}
