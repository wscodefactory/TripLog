import { useEffect, useState } from "react";
import { useLanguage } from "../../i18n/useLanguage";

type Prompt = Event & {prompt: () => Promise<unknown>};

export default function InstallApp() {
    const {t} = useLanguage();
    const [prompt,setPrompt] = useState<Prompt>();
    const [installed,setInstalled] = useState(() => matchMedia("(display-mode: standalone)").matches);
    useEffect(() => {
        function offer(event: Event) {
            event.preventDefault();
            setPrompt(event as Prompt);
        }
        const finish = () => setInstalled(true);
        window.addEventListener("beforeinstallprompt",offer);
        window.addEventListener("appinstalled",finish);
        return () => {
            window.removeEventListener("beforeinstallprompt",offer);
            window.removeEventListener("appinstalled",finish);
        };
    },[]);
    if (installed) return null;
    if (prompt) return <button className="theme-switch" onClick={async () => {
        setPrompt(undefined);
        await prompt.prompt().catch(() => undefined);
    }}>{t("installApp")}</button>;
    return <details style={{marginTop:14,fontSize:13}}>
        <summary style={{cursor:"pointer"}}>{t("installApp")}</summary>
        <p>{t("installHint")}</p>
    </details>;
}
