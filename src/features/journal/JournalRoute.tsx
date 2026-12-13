import { useRef, useState } from "react";
import { useLanguage } from "../../i18n/useLanguage";
import { useJournalPlaces } from "../../i18n/useJournalPlaces";
import JournalRouteMap, { type VisitStop } from "./JournalRouteMap";
import RoutePointSearch from "../routes/RoutePointSearch";

type DraftStop = VisitStop & { key: number };

export function JournalRouteEditor({
    initialStops,
    onChange,
    disabled,
}: {
    initialStops: VisitStop[];
    onChange: (stops: VisitStop[]) => void;
    disabled: boolean;
}) {
    const { t, language } = useLanguage();
    const [stops, setStops] = useState<DraftStop[]>(() =>
        initialStops.map((stop, key) => ({ ...stop, key }))
    );
    const nextKey = useRef(initialStops.length);
    const placeText = useJournalPlaces(stops, language);
    const [searchedStop, setSearchedStop] = useState<VisitStop | null>(null);

    function change(next: DraftStop[]) {
        setStops(next);
        onChange(
            next.map(({ lat, lng, name, address, customName, memo }) => ({
                lat,
                lng,
                name,
                address,
                customName,
                memo,
            }))
        );
    }

    function move(index: number, offset: number) {
        const next = stops.slice();
        const [stop] = next.splice(index, 1);
        next.splice(index + offset, 0, stop);
        change(next);
    }

    function append(stop: VisitStop) {
        change([...stops, { ...stop, key: nextKey.current++ }]);
    }

    return (
        <fieldset className="journal-route" disabled={disabled}>
            <legend>{t("journalRoute")}</legend>
            <p>{t("journalAddStopsHint")}</p>
            <RoutePointSearch
                label={t("journalSearchPlace")}
                placeholder={t("originExample")}
                initialPoint={null}
                appendStops
                onSelect={point => {
                    if (!point || disabled) return;
                    const stop = {
                        name: point.name,
                        address: point.address,
                        lat: point.latitude,
                        lng: point.longitude,
                    };
                    append(stop);
                    setSearchedStop(stop);
                }}
            />
            <JournalRouteMap
                stops={stops}
                focusStop={searchedStop}
                onAdd={disabled ? undefined : (lat, lng) => append({ lat, lng })}
            />
            <ol className="journal-stops">
                {stops.map((stop, index) => (
                    <li key={stop.key}>
                        <label>
                            {t("journalStopNumber", { n: index + 1 })}
                            <input
                                placeholder={t("journalStopName")}
                                value={placeText.display(stop).name}
                                onChange={event =>
                                    change(
                                        stops.map(item =>
                                            item.key === stop.key
                                                ? {
                                                      ...item,
                                                      name: event.target.value,
                                                      customName: true,
                                                  }
                                                : item
                                        )
                                    )
                                }
                            />
                        </label>
                        {stop.address && <p>{placeText.display(stop).address}</p>}
                        <label>
                            {t("journalStopMemo")}
                            <textarea
                                rows={2}
                                value={stop.memo ?? ""}
                                onChange={event =>
                                    change(
                                        stops.map(item =>
                                            item.key === stop.key
                                                ? { ...item, memo: event.target.value }
                                                : item
                                        )
                                    )
                                }
                            />
                        </label>
                        <div className="journal-stop-actions">
                            <button
                                type="button"
                                disabled={index === 0}
                                onClick={() => move(index, -1)}
                            >
                                {t("journalMoveEarlier")}
                            </button>
                            <button
                                type="button"
                                disabled={index === stops.length - 1}
                                onClick={() => move(index, 1)}
                            >
                                {t("journalMoveLater")}
                            </button>
                            <button
                                type="button"
                                onClick={() => change(stops.filter(item => item.key !== stop.key))}
                            >
                                {t("journalRemoveStop")}
                            </button>
                        </div>
                    </li>
                ))}
            </ol>
            {placeText.incomplete && (
                <p role="status">
                    {t("catalogTranslationFallback")}{" "}
                    <button type="button" onClick={placeText.retry}>
                        {t("retry")}
                    </button>
                </p>
            )}
        </fieldset>
    );
}

export function SavedJournalRoute({ stops }: { stops: VisitStop[] }) {
    const { t, language } = useLanguage();
    const placeText = useJournalPlaces(stops, language);
    if (!stops.length) return <p>{t("journalNoStops")}</p>;
    return (
        <section className="journal-saved-route" aria-label={t("journalRoute")}>
            <h3>
                {t(stops.length === 1 ? "journalRouteOne" : "journalRouteMany", {
                    n: stops.length,
                })}
            </h3>
            <JournalRouteMap stops={stops} />
            <ol>
                {stops.map((stop, index) => (
                    <li key={index}>
                        <strong>
                            {placeText.display(stop).name ||
                                t("journalUnnamedStop", { n: index + 1 })}
                        </strong>
                        {stop.address && <p>{placeText.display(stop).address}</p>}
                        {stop.memo && <p>{stop.memo}</p>}
                    </li>
                ))}
            </ol>
            {placeText.incomplete && (
                <p role="status">
                    {t("catalogTranslationFallback")}{" "}
                    <button type="button" onClick={placeText.retry}>
                        {t("retry")}
                    </button>
                </p>
            )}
        </section>
    );
}
