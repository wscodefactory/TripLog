import { Fragment, useState, type Ref } from "react";
import RoutePointSearch, { type RoutePoint } from "./RoutePointSearch";
import RouteResults, { type TravelMode } from "./RouteResults";

export type { RoutePoint } from "./RoutePointSearch";

type RouteSearchFormProps = {
    headingRef: Ref<HTMLHeadingElement>;
    end: RoutePoint | null;
    onEndChange: (point: RoutePoint | null) => void;
    destinationRevision: number;
};

export default function RouteSearchForm({ headingRef, end, onEndChange, destinationRevision }: RouteSearchFormProps) {
    const [start, setStart] = useState<RoutePoint | null>(null);
    const [swapCount, setSwapCount] = useState(0);
    const [travelMode, setTravelMode] = useState<TravelMode>("walking");

    function swapEndpoints() {
        if (!start || !end) return;
        setStart(end);
        onEndChange(start);
        setSwapCount(count => count + 1);
    }

    return (
        <section>
            <h2 ref={headingRef} tabIndex={-1}>길찾기</h2>

            <Fragment key={swapCount}>
                <RoutePointSearch
                    label="출발지"
                    placeholder="예: 서울숲"
                    initialPoint={start}
                    allowCurrentLocation
                    onSelect={setStart}
                />
                <RoutePointSearch
                    key={destinationRevision}
                    label="도착지"
                    placeholder="예: 뚝섬역"
                    initialPoint={end}
                    onSelect={onEndChange}
                />
            </Fragment>
            <button type="button" onClick={swapEndpoints} disabled={!start || !end}>
                출발지·도착지 바꾸기
            </button>

            {/* {start && end && (
                <p>선택한 경로: {start.name} → {end.name}</p>
            )} */}

            {start && end && (
                <RouteResults
                    key={[start.latitude, start.longitude, end.latitude, end.longitude].join(",")}
                    start={start}
                    end={end}
                    travelMode={travelMode}
                    onModeChange={setTravelMode}
                />
            )}
        </section>
    );
}
