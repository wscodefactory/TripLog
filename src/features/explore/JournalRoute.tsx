import { useRef, useState } from "react";
import { useLanguage } from "../../i18n/LanguageProvider";
import JournalRouteMap, { type VisitStop } from "./JournalRouteMap";

type DraftStop = VisitStop & { key: number };

export function JournalRouteEditor({ initialStops, onChange, disabled }: {
    initialStops: VisitStop[]; onChange: (stops: VisitStop[]) => void; disabled: boolean;
}) {
    const { t } = useLanguage();
    const [stops, setStops] = useState<DraftStop[]>(() => initialStops.map((stop, key) => ({ ...stop, key })));
    const nextKey = useRef(initialStops.length);

    function change(next: DraftStop[]) {
        setStops(next);
        onChange(next.map(({ lat, lng, name, memo }) => ({ lat, lng, name, memo })));
    }

    function move(index: number, offset: number) {
        const next = stops.slice();
        const [stop] = next.splice(index, 1);
        next.splice(index + offset, 0, stop);
        change(next);
    }

    return <fieldset className="journal-route" disabled={disabled}>
        <legend>{t("journalRoute")}</legend>
        <p>{t("journalAddStopsHint")}</p>
        <JournalRouteMap stops={stops} onAdd={disabled ? undefined : (lat, lng) => {
            change([...stops, { key: nextKey.current++, lat, lng }]);
        }}/>
        <ol className="journal-stops">
            {stops.map((stop, index) => <li key={stop.key}>
                <label>{t("journalStopNumber", { n: index + 1 })}
                    <input placeholder={t("journalStopName")} value={stop.name ?? ""} onChange={event =>
                        change(stops.map(item => item.key === stop.key ? { ...item, name: event.target.value } : item))}/>
                </label>
                <label>{t("journalStopMemo")}
                    <textarea rows={2} value={stop.memo ?? ""} onChange={event =>
                        change(stops.map(item => item.key === stop.key ? { ...item, memo: event.target.value } : item))}/>
                </label>
                <div className="journal-stop-actions">
                    <button type="button" disabled={index === 0} onClick={() => move(index, -1)}>{t("journalMoveEarlier")}</button>
                    <button type="button" disabled={index === stops.length - 1} onClick={() => move(index, 1)}>{t("journalMoveLater")}</button>
                    <button type="button" onClick={() => change(stops.filter(item => item.key !== stop.key))}>{t("journalRemoveStop")}</button>
                </div>
            </li>)}
        </ol>
    </fieldset>;
}

export function SavedJournalRoute({ stops }: { stops: VisitStop[] }) {
    const { t } = useLanguage();
    if (!stops.length) return <p>{t("journalNoStops")}</p>;
    return <section className="journal-saved-route" aria-label={t("journalRoute")}>
            <h3>{t(stops.length === 1 ? "journalRouteOne" : "journalRouteMany", { n: stops.length })}</h3>
            <JournalRouteMap stops={stops}/>
            <ol>{stops.map((stop, index) => <li key={index}>
                <strong>{stop.name || t("journalUnnamedStop", { n: index + 1 })}</strong>
                {stop.memo && <p>{stop.memo}</p>}
            </li>)}</ol>
    </section>;
}
