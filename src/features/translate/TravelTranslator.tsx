import { useState, type FormEvent } from "react";
import { useLanguage } from "../../i18n/useLanguage";
import { translatorTranslations } from "../../i18n/translatorTranslations";
import type { Language } from "../../i18n/translations";

type TranslatorKey = keyof typeof translatorTranslations.ko;

function getErrorKey(status: number, code: unknown): TranslatorKey {
    if (status === 429) return "translatorLimit";
    switch (code) {
        case "INVALID_TEXT": return "translatorInvalidText";
        case "INVALID_TARGET": return "translatorInvalidTarget";
        case "EMPTY_RESULT": return "translatorEmptyResult";
        case "TRANSLATION_BUSY": return "translatorBusy";
        default: return "translatorFailed";
    }
}

export default function TravelTranslator() {
    const { language, t } = useLanguage();
    const [text, setText] = useState("");
    const [target, setTarget] = useState<Language>("en");
    const [translation, setTranslation] = useState("");
    const [error, setError] = useState<TranslatorKey | null>(null);
    const [loading, setLoading] = useState(false);
    const [copyMessage, setCopyMessage] = useState<TranslatorKey | null>(null);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        const sourceText = text.trim();
        if (!sourceText || loading) return;

        setLoading(true);
        setError(null);
        setTranslation("");
        setCopyMessage(null);

        try {
            const response = await fetch("/api/translate", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ text: sourceText, target }),
            });

            const result = await response.json().catch(() => null);
            if (!response.ok) {
                setError(getErrorKey(response.status, result?.code));
            } else if (typeof result?.translation === "string" && result.translation.trim()) {
                setTranslation(result.translation);
            } else {
                setError("translatorEmptyResult");
            }
        } catch {
            setError("translatorOffline");
        } finally {
            setLoading(false);
        }
    }

    async function handleCopy() {
        try {
            await navigator.clipboard.writeText(translation);
            setCopyMessage("translatorCopied");
        } catch {
            setCopyMessage("translatorCopyFailed");
        }
    }

    return (
        <>
            <div className="page-heading">
                <h1>{t("travelTranslator")}</h1>
            </div>

            <form className="panel journal-form" onSubmit={handleSubmit}>
                <label>
                    {t("translatorInput")}
                    <textarea
                        value={text}
                        onChange={event => {
                            setText(event.target.value);
                            setTranslation("");
                            setCopyMessage(null);
                            setError(null);
                        }}
                        placeholder={t("translatorExample")}
                        maxLength={1000}
                        rows={4}
                        disabled={loading}
                        required
                    />
                </label>

                <label>
                    {t("translatorTarget")}
                    <select
                        value={target}
                        onChange={event => {
                            setTarget(event.target.value as Language);
                            setTranslation("");
                            setCopyMessage(null);
                            setError(null);
                        }}
                        disabled={loading}
                    >
                        <option value="ko">{t("translatorKorean")}</option>
                        <option value="en">{t("translatorEnglish")}</option>
                        <option value="ja">{t("translatorJapanese")}</option>
                    </select>
                </label>

                <button
                    type="submit"
                    className="primary"
                    disabled={loading || !text.trim()}
                >
                    {t(loading ? "translatorLoading" : "translatorSubmit")}
                </button>
            </form>

            {error === "translatorBusy" ? (
                <div role="alert">
                    <p lang={language}>{t("translatorBusy")}</p>
                    {target !== language && <p lang={target}>{translatorTranslations[target].translatorBusy}</p>}
                </div>
            ) : error && <p role="alert">{t(error)}</p>}
            <div aria-live="polite">
                {translation && (
                    <section className="panel">
                        <h2>{t("translatorResult")}</h2>
                        <p lang={target} style={{ whiteSpace: "pre-wrap" }}>
                            {translation}
                        </p>
                        <button type="button" className="pill" onClick={handleCopy}>
                            {t("translatorCopy")}
                        </button>
                        <span role="status">{copyMessage && t(copyMessage)}</span>
                    </section>
                )}
            </div>
        </>
    );
}
