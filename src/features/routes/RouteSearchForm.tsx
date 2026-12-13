import { useLanguage } from "../../i18n/useLanguage";
import { useState, type Ref } from "react";
import { Icon } from "../../components/ui/Icons";
import RoutePointSearch, { type RoutePoint } from "./RoutePointSearch";
import RouteResults, { type TravelMode } from "./RouteResults";
import RouteOverview from "./RouteOverview";

export type { RoutePoint } from "./RoutePointSearch";

type RouteSearchFormProps = {
    headingRef: Ref<HTMLHeadingElement>;
    end: RoutePoint | null;
    onEndChange: (point: RoutePoint | null) => void;
    destinationRevision: number;
};

export default function RouteSearchForm({
    headingRef,
    end,
    onEndChange,
    destinationRevision,
}: RouteSearchFormProps) {
    const { t } = useLanguage();
    const [start, setStart] = useState<RoutePoint | null>(null);
    const [swapCount, setSwapCount] = useState(0);
    const [travelMode, setTravelMode] = useState<TravelMode>("walking");
    const [mapPanel, setMapPanel] = useState<HTMLDivElement | null>(null);

    function swapEndpoints() {
        if (!start || !end) return;
        setStart(end);
        onEndChange(start);
        setSwapCount(count => count + 1);
    }

    return (
        <section className="route-workspace">
            <div className="route-inputs" role="region" aria-label={t("routeInputs")} tabIndex={0}>
                <h2 ref={headingRef} tabIndex={-1}>
                    {t("whereTo")}
                </h2>

                <RoutePointSearch
                    key={`start-${swapCount}`}
                    label={t("origin")}
                    placeholder={t("originExample")}
                    initialPoint={start}
                    allowCurrentLocation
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
                    <Icon name="shuffle" size={22} />
                </button>
                <RoutePointSearch
                    key={`end-${swapCount}-${destinationRevision}`}
                    label={t("destination")}
                    placeholder={t("destinationExample")}
                    initialPoint={end}
                    onSelect={onEndChange}
                />
                <p className="route-hint">{t("routeHint")}</p>
                {start && end && mapPanel && (
                    <RouteResults
                        key={[start.latitude, start.longitude, end.latitude, end.longitude].join(
                            ","
                        )}
                        start={start}
                        end={end}
                        travelMode={travelMode}
                        mapPanel={mapPanel}
                        onModeChange={setTravelMode}
                    />
                )}
            </div>
            <div className="route-map-panel" ref={setMapPanel}>
                {(!start || !end) && <RouteOverview point={end ?? start} />}
            </div>
        </section>
    );
}
