import { useLanguage } from "../../i18n/useLanguage";
import { Activity, useEffect, useRef, useState } from "react";
import { formatDuration } from "./formatDuration";
import { Icon } from "../../components/ui/Icons";
import type { RoutePoint } from "./RoutePointSearch";
import WalkingRouteLookup from "./walking/WalkingRouteLookup";
import TransitRouteList from "./transit/TransitRouteList";
import DrivingRouteList from "./driving/DrivingRouteList";

const travelModes = [
    { id: "walking", icon: "walk", Results: WalkingRouteLookup },
    { id: "transit", icon: "train", Results: TransitRouteList },
    { id: "driving", icon: "car", Results: DrivingRouteList },
] as const;

export type TravelMode = (typeof travelModes)[number]["id"];

export type RouteLookupProps = {
    mapPanel: HTMLDivElement | null;
    start: RoutePoint;
    end: RoutePoint;
    onDurations: (seconds: number[]) => void;
};

type RouteResultsProps = {
    mapPanel: HTMLDivElement | null;
    start: RoutePoint;
    end: RoutePoint;
    travelMode: TravelMode;
    onModeChange: (mode: TravelMode) => void;
};

export function ModePicker({ travelMode, onModeChange, minutesByMode }: {
    travelMode: TravelMode;
    onModeChange: (mode: TravelMode) => void;
    minutesByMode?: Partial<Record<TravelMode, number>>;
}) {
    const { t } = useLanguage();
    const modes = useRef<HTMLFieldSetElement>(null);
    const comparing = minutesByMode !== undefined;
    useEffect(() => {
        // 작은 화면에서도 검색 직후 이동 수단을 바로 고를 수 있게 해요.
        if (comparing) modes.current?.scrollIntoView({ block: "nearest" });
    }, [comparing]);
    return (
        <fieldset ref={modes} className="route-modes travel-modes">
            <legend>{t("travelModes")}</legend>
            <div className="route-mode-options">
                {travelModes.map(({ id, icon }) => (
                    <label key={id}>
                        <input type="radio" name="travel-mode" checked={travelMode === id}
                            onChange={() => onModeChange(id)} />
                        <Icon name={icon} size={20} />
                        {t(id)}
                        {minutesByMode?.[id] !== undefined && (
                            <small>{formatDuration(t, minutesByMode[id])}</small>
                        )}
                    </label>
                ))}
            </div>
        </fieldset>
    );
}

export default function RouteResults({
    start,
    end,
    travelMode,
    onModeChange,
    mapPanel,
}: RouteResultsProps) {
    const { t } = useLanguage();
    const [minutesByMode, setMinutesByMode] = useState<Partial<Record<TravelMode, number>>>({});
    const comparisons = travelModes
        .flatMap(({ id }) => {
            const minutes = minutesByMode[id];
            return minutes === undefined ? [] : [{ id, minutes }];
        })
        .sort((a, b) => a.minutes - b.minutes);

    return (
        <>
            <p className="selected-route">
                <Icon name="route" size={17} />
                {t("selectedRoute", {
                    start: start.isCurrentLocation ? t("currentLocation") : start.name,
                    end: end.isCurrentLocation ? t("currentLocation") : end.name,
                })}
            </p>
            <ModePicker travelMode={travelMode} onModeChange={onModeChange} minutesByMode={minutesByMode} />
            {comparisons.length >= 2 && (
                <p className="route-comparison">
                    {t("fastestComparison")} ·{" "}
                    {comparisons
                        .map(({ id, minutes }) => `${t(id)} ${formatDuration(t, minutes)}`)
                        .join(" · ")}
                </p>
            )}
            {/* 같은 구간에서는 다른 이동수단을 보고 돌아와도 조회 결과를 유지해요. */}
            {travelModes.map(({ id, Results }) => (
                <Activity key={id} mode={travelMode === id ? "visible" : "hidden"}>
                    <Results
                        mapPanel={travelMode === id ? mapPanel : null}
                        start={start}
                        end={end}
                        onDurations={seconds => {
                            const durations = seconds.filter(
                                value => Number.isFinite(value) && value >= 0
                            );
                            if (durations.length === 0) return;
                            const minutes = Math.ceil(Math.min(...durations) / 60);
                            setMinutesByMode(previous => ({ ...previous, [id]: minutes }));
                        }}
                    />
                </Activity>
            ))}
        </>
    );
}
