import { useEffect, useState } from "react";
import { auth } from "../auth/useAdminSession";
import { useLanguage } from "../../i18n/useLanguage";

async function compress(file: File) {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 12000000) throw new Error();
    const image = await createImageBitmap(file);
    try {
        const canvas = document.createElement("canvas");
        const scale = Math.min(1, 960 / Math.max(image.width, image.height));
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error();
        ctx.fillStyle = "white";
        ctx.fillRect(0,0,canvas.width,canvas.height);
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        for (const quality of [.82,.65,.45,.3]) {
            const data = canvas.toDataURL("image/jpeg", quality);
            if (data.length <= 320000) return data;
        }
        throw new Error();
    } finally { image.close(); }
}

type Props = {id?: string; initial?: string[]; onChange?: (next: string[]) => void;
    onBusy?: (busy: boolean) => void; disabled?: boolean};

export default function JournalPhotos({id, initial, onChange, onBusy, disabled}: Props) {
    const {t} = useLanguage();
    const [photos, setPhotos] = useState<string[] | null>(id ? null : initial ?? []);
    const [failed, setFailed] = useState(false);
    const [busy, setBusy] = useState(false);
    useEffect(() => {
        if (!id) return;
        let active = true;
        void auth.from("journal_entries").select("photos").eq("id",id).single().then(({data,error}) => {
            if (!active) return;
            if (error) setFailed(true);
            else setPhotos(data.photos);
        });
        return () => {active = false;};
    }, [id]);
    function change(next: string[]) {
        setPhotos(next);
        onChange?.(next);
        setFailed(false);
    }
    async function add(files: File[]) {
        if (!photos || !files.length) return;
        if (files.length + photos.length > 3) return setFailed(true);
        setBusy(true);
        onBusy?.(true);
        try {
            const next = [...photos];
            for (const file of files) next.push(await compress(file));
            change(next);
        } catch { setFailed(true); }
        finally {setBusy(false); onBusy?.(false);}
    }
    if (!onChange && photos?.length === 0) return null;
    return <section className="trip-tool" style={{gridColumn:"1 / -1"}}>
        {onChange && <label>{t("journalPhotos")}
            <input type="file" multiple accept="image/jpeg,image/png,image/webp" disabled={!photos || busy || disabled || photos.length >= 3}
                onChange={e => {void add(Array.from(e.target.files ?? [])); e.target.value = "";}} />
        </label>}
        {failed && <small role="alert">{t("photoFailure")}</small>}
        {(!photos || busy) && !failed && <small>{t("pageLoading")}</small>}
        <div className="trip-row">{photos?.map((url,i) => url.startsWith("data:image/jpeg;base64,") &&
            <div key={i} style={{flex:"1 1 130px"}}>
                <img style={{width:"100%", borderRadius:12}} src={url} alt={t("journalTitle")+" "+(i+1)} />
                {onChange && <button type="button" disabled={busy || disabled}
                    onClick={() => change(photos.filter((_,n) => n !== i))}>{t("delete")}</button>}
            </div>)}</div>
    </section>;
}
