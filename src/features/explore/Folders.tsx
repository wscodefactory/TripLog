import { useState } from "react";
import { useLanguage } from "../../i18n/useLanguage";
import { auth } from "../auth/useAdminSession";
import { placeKey, type Place } from "./catalog";

type Props = {places: Place[]; folders: Map<string,string>; filter: string;
    onFilter: (filter:string) => void; onChanged: (place:Place,value:string) => void};

export default function Folders({places,folders,filter,onFilter,onChanged}: Props) {
    const {t} = useLanguage();
    const [key,setKey] = useState("");
    const [busy,setBusy] = useState(false);
    const [status,setStatus] = useState<"folderSaved"|"favoriteFailed"|null>(null);
    const options = [...new Set(folders.values())].sort();
    const place = places.find(p => placeKey(p) === key);
    async function save(value: string) {
        if (busy || !place) return;
        setBusy(true);
        const type = place.kind === "restaurants" ? "restaurant" : "attraction";
        try {
            const {error} = await auth.from(type+"_favorites").update({folder:value || null})
                .eq(type+"_id",place.id).select("folder").single();
            if (error) throw error;
            onChanged(place,value);
            onFilter(value);
            setStatus("folderSaved");
        } catch { setStatus("favoriteFailed"); }
        finally { setBusy(false); }
    }
    return <details className="trip-tool">
        <summary>{t("folders")} · {filter || t("allPlacesTab")}</summary>
        <div className="trip-row">
            {["",...options].map(name => <button key={name} aria-pressed={filter===name}
                onClick={() => onFilter(name)}>{name || t("allPlacesTab")}</button>)}
        </div>
        <form className="trip-row" onSubmit={e => {
            e.preventDefault();
            void save(String(new FormData(e.currentTarget).get("folder") ?? "").trim());
        }}>
            <select disabled={busy} aria-label={t("savedPlaces")} value={place ? key : ""} required
                onChange={e => {setKey(e.target.value);setStatus(null);}}>
                <option value="" disabled>{t("savedPlaces")}</option>
                {places.map(p => <option key={placeKey(p)} value={placeKey(p)}>{p.name}</option>)}
            </select>
            <input key={key} name="folder" maxLength={40} list="saved-folders" disabled={busy || !place}
                defaultValue={folders.get(key) ?? ""} aria-label={t("folderHint")} placeholder={t("folderHint")} />
            <datalist id="saved-folders">{options.map(n => <option key={n} value={n}/>)}</datalist>
            <button disabled={busy || !place}>{t("journalSave")}</button>
        </form>
        <small>{t("folderHint")}</small>
        {status && <p role="status">{t(status)}</p>}
    </details>;
}
