import { Activity, useState } from "react";
import type { RoutePoint } from "./RoutePointSearch";
import WalkingRouteLookup from "./WalkingRouteLookup";
import TransitRouteList from "./TransitRouteList";
import DrivingRouteList from "./DrivingRouteList";

const travelModes = [
    { id: "walking", label: "도보", Results: WalkingRouteLookup },
    { id: "transit", label: "대중교통", Results: TransitRouteList },
    { id: "driving", label: "차량", Results: DrivingRouteList },
] as const;

export type TravelMode = (typeof travelModes)[number]["id"];

export type RouteLookupProps = {
    start: RoutePoint;
    end: RoutePoint;
    onDurations: (seconds: number[]) => void;
};

type RouteResultsProps = {
    start: RoutePoint;
    end: RoutePoint;
    travelMode: TravelMode;
    onModeChange: (mode: TravelMode) => void;
};

export default function RouteResults({ start, end, travelMode, onModeChange }: RouteResultsProps) {
    const [minutesByMode, setMinutesByMode] = useState<Partial<Record<TravelMode, number>>>({});
    const comparisons = travelModes.flatMap(({ id, label }) => {
        const minutes = minutesByMode[id];
        return minutes === undefined ? [] : [{ label, minutes }];
    }).sort((a, b) => a.minutes - b.minutes);

    return (
        <>
            <p>선택한 경로: {start.name} → {end.name}</p>
            <fieldset>
                <legend>이동수단</legend>
                {travelModes.map(({ id, label }) => (
                    <label key={id}>
                        <input
                            type="radio"
                            name="travel-mode"
                            checked={travelMode === id}
                            onChange={() => onModeChange(id)}
                        />
                        {label}
                    </label>
                ))}
            </fieldset>
            {comparisons.length >= 2 && (
                <p>
                    가장 빠른 경로 기준 · {comparisons.map(({ label, minutes }) => `${label} ${minutes}분`).join(" · ")}
                </p>
            )}
            {/* 같은 구간에서는 다른 이동수단을 보고 돌아와도 조회 결과를 유지해요. */}
            {travelModes.map(({ id, Results }) => (
                <Activity key={id} mode={travelMode === id ? "visible" : "hidden"}>
                    <Results
                        start={start}
                        end={end}
                        onDurations={seconds => {
                            const durations = seconds.filter(value => Number.isFinite(value) && value >= 0);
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
