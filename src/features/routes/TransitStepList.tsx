import type { TransitStep } from "./TransitRouteMap";

const stepLabels = {
    WALKING: "도보",
    BUS: "버스",
    SUBWAY: "지하철",
};

export default function TransitStepList({ steps }: { steps: TransitStep[] }) {
    if (steps.length === 0) return null;

    return (
        <section>
            <h3>이동 순서</h3>
            <ol>
                {steps.map(({ properties }, index) => (
                    <li key={index}>
                        <strong>{stepLabels[properties.type]}</strong>
                        {" · "}{properties.distance.toLocaleString("ko-KR")}m
                        {" · "}{Math.ceil(properties.time / 60)}분
                        {properties.guidance && <div>{properties.guidance}</div>}
                        {properties.type !== "WALKING" &&
                            properties.stops &&
                            properties.stops.length >= 2 && (
                                <div>
                                    승차: {properties.stops[0].name}
                                    {" → "}
                                    하차: {properties.stops[properties.stops.length - 1].name}
                                </div>
                            )}
                    </li>
                ))}
            </ol>
        </section>
    );
}
