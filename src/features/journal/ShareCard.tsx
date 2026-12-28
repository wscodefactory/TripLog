import { useEffect, useState } from "react";
import { useLanguage } from "../../i18n/useLanguage";

type Story = {title: string; date: string; note: string};

function renderCard({title,date,note}: Story) {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1080;
    const ctx = canvas.getContext("2d")!;
    const sky = ctx.createLinearGradient(0,0,1080,1080);
    sky.addColorStop(0,"#ffe695");
    sky.addColorStop(1,"#ffce42");
    ctx.fillStyle = sky;
    ctx.fillRect(0,0,1080,1080);
    ctx.fillStyle = "#714909";
    ctx.font = "bold 44px sans-serif";
    ctx.fillText("TripLog",80,112);
    ctx.font = "34px sans-serif";
    ctx.fillText(date,780,110);
    ctx.fillRect(80,165,920,2);
    function lines(text: string, size: number, top: number, limit: number) {
        ctx.font = (size > 50 ? "bold " : "") + size + "px sans-serif";
        const rows = [];
        let line = "";
        for (const char of text) {
            if (char === "\n" || ctx.measureText(line + char).width > 875) {
                rows.push(line);
                line = "";
                if (rows.length === limit) { rows[limit-1] += "…"; break; }
            }
            if (char !== "\n") line += char;
        }
        if (line) rows.push(line);
        rows.forEach((row,i) => ctx.fillText(row,80,top + i*size*1.45,920));
    }
    ctx.fillStyle = "#342c1d";
    lines(title,64,290,3);
    ctx.fillStyle = "#493313";
    lines(note,38,585,8);
    return canvas;
}

export default function ShareCard({entry}: {entry:Story}) {
    const {t} = useLanguage();
    const [open,setOpen] = useState(false);
    const [card,setCard] = useState<{url:string;file:File}>();
    const [failed,setFailed] = useState(false);
    useEffect(() => {
        if (!open) return;
        let active = true;
        let url = "";

        renderCard(entry).toBlob(blob => {
            if (!active) return;
            if (!blob) return setFailed(true);
            url = URL.createObjectURL(blob);
            setCard({url,file:new File([blob],"TripLog-"+entry.date+".png",{type:"image/png"})});
        });
        return () => { active=false; if (url) URL.revokeObjectURL(url); };
    },[entry,open]);
    return <details className="trip-tool" onToggle={e => {
        setOpen(e.currentTarget.open);
        setFailed(false);
        if (!e.currentTarget.open) setCard(undefined);
    }}>
        <summary>{t("shareStory")}</summary>
        {open && card && <>
            <img style={{width:"100%",maxWidth:420,borderRadius:16,marginTop:14}} src={card.url} alt={t("shareStory")} />
            <div className="trip-row">
                <a className="pill" download={card.file.name} href={card.url}>{t("saveImage")}</a>
                {navigator.canShare?.({files:[card.file]}) && <button onClick={() =>
                    navigator.share({files:[card.file]}).catch(e => {if (e.name !== "AbortError") setFailed(true);})
                }>{t("sendImage")}</button>}
            </div>
        </>}
        {failed && <p role="alert">{t("shareFailed")}</p>}
    </details>;
}
