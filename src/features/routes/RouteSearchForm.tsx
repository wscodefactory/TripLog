import { useLanguage } from "../../i18n/useLanguage";
import { useState } from "react";
import { Icon } from "../../components/ui/Icons";
import RoutePointSearch, { type RoutePoint } from "./RoutePointSearch";
import { pointKey } from "./recentRoutePoints";
import { HistoryNotice } from "../history/SearchHistoryProvider";
import { useSearchHistory } from "../history/useSearchHistory";
import RouteResults, { ModePicker, type TravelMode } from "./RouteResults";
import RouteOverview from "./RouteOverview";
import { RouteMapContext, useMapPin } from "./map/useMapPin";
import "../../style/routes/planner.css";
import "../../style/routes/point-search.css";

type RouteSearchFormProps = {
    initialStart?: RoutePoint;
    end: RoutePoint | null;
    onEndChange: (point: RoutePoint | null) => void;
    destinationRevision: number;
};

export default function RouteSearchForm({
    initialStart,
    end,
    onEndChange,
    destinationRevision,
}: RouteSearchFormProps) {
    const { t } = useLanguage();
    const [start, setStart] = useState<RoutePoint | null>(initialStart ?? null);
    const [swapCount, setSwapCount] = useState(0);
    const [pinChanges, setPinChanges] = useState({ start: 0, end: 0 });
    const { draft, bind, clear } = useMapPin();
    const [travelMode, setTravelMode] = useState<TravelMode>("walking");
    const [mapPanel, setMapPanel] = useState<HTMLDivElement | null>(null);
    const [expandedRevision, setExpandedRevision] = useState<number | null>(null);
    const expanded = expandedRevision === destinationRevision;
    const hasMap = typeof kakao !== "undefined" && !!kakao.maps;

    const { route_points, dispatch } = useSearchHistory();
    const samePoint = !!start && !!end && (pointKey(start) === pointKey(end) ||
        (start.latitude === end.latitude && start.longitude === end.longitude));

    const history = {
        recent: route_points ?? [],
        remove: (point?: RoutePoint) => dispatch({ type: "removePoint", key: point && pointKey(point) }),
        remember: (point: RoutePoint) => dispatch({ type: "rememberPoint", point }),
    };

    function acceptPin(field: "start" | "end") {
        if (!draft || draft.loading) return;
        const { point } = draft;
        history.remember(point);
        if (field === "start") setStart(point);
        else onEndChange(point);
        // 선택한 칸에서만 이전 자동완성 및 위치 요청을 취소해요.
        setPinChanges(previous => ({ ...previous, [field]: previous[field] + 1 }));
        if (field === "start" ? end : start) setExpandedRevision(null);
        clear();
    }

    function resetRoute() {
        clear();
        setStart(null);
        onEndChange(null);
        setSwapCount(count => count + 1);
        setTravelMode("walking");
    }

    function swapEndpoints() {
        if (!start || !end) return;
        clear();
        setStart(end);
        onEndChange(start);
        setSwapCount(count => count + 1);
    }

    return (
        <RouteMapContext.Provider value={bind}>
        <section className="route-workspace" data-expanded={expanded}
            onKeyDown={event => {
                if (event.key !== "Escape" || event.defaultPrevented) return;
                if (draft) clear();
                else setExpandedRevision(null);
            }}>
            <div className="route-inputs" role="region" aria-label={t("routeInputs")} tabIndex={0}>
                <div className="route-title">
                    <h2 tabIndex={-1}>{t("whereTo")}</h2>
                    <button type="button" className="reset-link" onClick={resetRoute}>
                        <Icon name="close" size={14} /> {t("resetRoute")}
                    </button>
                </div>

                <HistoryNotice />
                <div className="route-endpoints">
                    <RoutePointSearch
                        key={`start-${swapCount}-${pinChanges.start}`}
                        label={t("origin")}
                        placeholder={t("originExample")}
                        initialPoint={start}
                        endpoint="start"
                        history={history}
                        otherPoint={end}
                        onSelect={setStart}
                    />
                    <button
                        type="button"
                        className="route-swap"
                        onClick={swapEndpoints}
                        disabled={!start || !end}
                        aria-label={t("swapEndpoints")}
                        title={t("swapEndpoints")}
                    >
                        <Icon key={swapCount} name="swap" size={18} />
                    </button>
                    <RoutePointSearch
                        key={`end-${swapCount}-${destinationRevision}-${pinChanges.end}`}
                        label={t("destination")}
                        placeholder={t("destinationExample")}
                        initialPoint={end}
                        endpoint="end"
                        history={history}
                        otherPoint={start}
                        onSelect={onEndChange}
                    />
                </div>
                {(!start || !end || samePoint) && <ModePicker travelMode={travelMode} onModeChange={setTravelMode} />}
                {samePoint ? <p role="alert">{t("sameRoutePoint")}</p>
                    : (!start || !end) && <p className="route-hint">{t("routeHint")}</p>}
                {travelMode === "walking" && (!start || !end) && <p className="walking-note">
                    {t("walkPrivacy")} <a href="https://routing.openstreetmap.de/about.html" target="_blank" rel="noreferrer">OSRM</a>
                </p>}
                {start && end && !samePoint && mapPanel && (
                    <RouteResults
                        key={[start.latitude, start.longitude, end.latitude, end.longitude].join(",")}
                        start={start}
                        end={end}
                        travelMode={travelMode}
                        mapPanel={hasMap ? mapPanel : null}
                        onModeChange={setTravelMode}
                    />
                )}
            </div>
            <div className="route-map-panel" ref={setMapPanel}>
                {hasMap && !draft && (!start || !end || expanded) &&
                    <span className="map-pick-hint"><Icon name="pin" size={15} />{t("mainMapHint")}</span>}
                {draft && (
                    <div className="map-pick-card" data-above={draft.above} role="group" aria-label={t("pickMap")}>
                        <div className="map-pick-info">
                            <Icon name="pin" size={19} />
                            <div aria-live="polite">
                                <strong>{draft.loading ? t("readingAddress") : draft.point.name}</strong>
                                {!draft.loading && draft.point.road && draft.point.lot &&
                                    <small>{t("lotLabel")} {draft.point.lot}</small>}
                                {!draft.loading && !draft.point.address && <small>{t("pinWithoutAddress")}</small>}
                            </div>
                            <button type="button" aria-label={t("cancel")} onClick={clear}>
                                <Icon name="close" size={17} />
                            </button>
                        </div>
                        <div className="map-pick-actions">
                            <button type="button" disabled={draft.loading} onClick={() => acceptPin("start")}>
                                {t("confirmRoutePoint", { field: t("origin") })}
                            </button>
                            <button type="button" className="primary" disabled={draft.loading} onClick={() => acceptPin("end")}>
                                {t("confirmRoutePoint", { field: t("destination") })}
                            </button>
                        </div>
                    </div>
                )}
                <button className="map-toggle" type="button" aria-pressed={expanded}
                    aria-label={t(expanded ? "showRouteSearch" : "expandMap")}
                    onClick={() => setExpandedRevision(expanded ? null : destinationRevision)}>
                    <Icon name={expanded ? "back" : "map"} size={17} />
                    <span>{t(expanded ? "showRouteSearch" : "expandMap")}</span>
                </button>
                {(!hasMap || !start || !end || samePoint) && <RouteOverview start={start} end={end} />}
            </div>
        </section>
        </RouteMapContext.Provider>
    );
}
