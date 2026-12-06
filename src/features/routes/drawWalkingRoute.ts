import { addRouteArrows } from "./addRouteArrows";

export function drawWalkingRoute(map: kakao.maps.Map, path: kakao.maps.LatLng[]) {
    const walked = new kakao.maps.Polyline({ path: [], strokeWeight: 7, strokeColor: "#64748b", strokeOpacity: 1 });
    const ahead = new kakao.maps.Polyline({ map, path, strokeWeight: 9, strokeColor: "#2563eb", strokeOpacity: 0.9, zIndex: 1 });
    const arrows = addRouteArrows(map, path);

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
            arrows.showAheadOf(position);
        },
        remove() {
            walked.setMap(null);
            ahead.setMap(null);
            arrows.remove();
        },
    };
}
