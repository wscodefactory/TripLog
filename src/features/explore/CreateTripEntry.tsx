import { useState } from "react";
import { useLanguage } from "../../i18n/useLanguage";
import { auth } from "../auth/useAdminSession";
import type { Plan } from "../history/itineraries";
import type { Stop } from "./schedule";
import { tripEntry } from "./tripJournal";

export function CreateTripEntry({owner,plan,points}:{owner:string;plan:Plan;points:Stop[]}) {
    const {t}=useLanguage();
    const [busy,setBusy]=useState(false);
    const [error,setError]=useState(false);
    const [today]=useState(()=>new Date().toLocaleDateString("sv-SE"));
    const body=tripEntry(plan,points,today,t("myCourse"));
    async function create() {
        if (!body || busy) return;
        setBusy(true);
        setError(false);
        const id=crypto.randomUUID();
        const {error}=await auth.from("journal_drafts").insert({id,user_id:owner,body});
        if (error) { setError(true);setBusy(false);return; }
        location.hash="journal?draft="+id;
    }
    return <div className="trip-row">
        <button onClick={create} disabled={!body || busy}>{busy ? t("saving") : t("toJournal")}</button>
        {!body && <small>{t("noLocation")}</small>}
        {error && <span role="alert">{t("draftFailed")}</span>}
    </div>;
}
