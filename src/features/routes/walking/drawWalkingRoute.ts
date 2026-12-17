import { routeColors, routeLines } from "../map/routeLines";
import { addRouteArrows } from "../map/addRouteArrows";
import type { WalkingMapPoint } from "./walkingNavigation";

export function drawWalkingRoute(
    map: kakao.maps.Map,
    path: kakao.maps.LatLng[],
    points: WalkingMapPoint[],
) {
    const sections: { from: number; end: number; line: ReturnType<typeof drawSection> }[] = [];
    for (let from = 0; from < path.length - 1; ) {
        const approximate = !!points[from].approximateNext;
        let end = from + 1;
        while (end < path.length - 1 && !!points[end].approximateNext === approximate) end++;
        sections.push({ from, end, line: drawSection(map, path.slice(from, end + 1), approximate) });
        from = end;
    }
    return {
        setProgress(position: number) {
            for (const { from, end, line } of sections) {
                line.setProgress(Math.max(0, Math.min(position, end) - from));
            }
        },
        remove() {
            sections.forEach(section => section.line.remove());
        },
    };
}

function drawSection(map: kakao.maps.Map, path: kakao.maps.LatLng[], approximate: boolean) {
    const [outline, ahead] = routeLines(map, path, routeColors.walking, approximate);
    const walked = new kakao.maps.Polyline({
        path: [],
        strokeStyle: approximate ? "shortdash" : "solid",
        zIndex: 1,
        strokeWeight: 7,
        strokeColor: routeColors.walked,
        strokeOpacity: 1,
    });
    const arrows = approximate ? null : addRouteArrows(map, path);

    function draw(line: kakao.maps.Polyline, section: kakao.maps.LatLng[]) {
        if (section.length < 2) {
            line.setMap(null);
            return;
        }
        line.setPath(section);
        if (line.getMap() !== map) line.setMap(map);
    }

    return {
        setProgress(position: number) {
            const index = Math.floor(position);
            const fraction = position - index;
            const before = path.slice(0, index + 1);
            const after = path.slice(index + 1);
            const from = path[index];
            let boundary = from;
            if (fraction > 0 && after.length) {
                const to = after[0];
                boundary = new kakao.maps.LatLng(
                    from.getLat() + fraction * (to.getLat() - from.getLat()),
                    from.getLng() + fraction * (to.getLng() - from.getLng()),
                );
                before.push(boundary);
            }
            after.unshift(boundary);
            draw(walked, before);
            draw(ahead, after);
            arrows?.showAheadOf(position);
        },
        remove() {
            outline.setMap(null);
            walked.setMap(null);
            ahead.setMap(null);
            arrows?.remove();
        },
    };
}
