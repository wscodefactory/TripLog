export function addRouteArrows(
    map: kakao.maps.Map,
    path: kakao.maps.LatLng[],
) {
    const arrows: { overlay: kakao.maps.CustomOverlay; icon: HTMLElement; position: number }[] = [];
    let walkedPosition = 0;
    const spacing = 16; 

    function clearArrows() {
        for (const { overlay } of arrows) {
            overlay.setMap(null);
        }
        arrows.length = 0;
    }

    function drawArrows() {
        clearArrows();

        const projection = map.getProjection();
        const bounds = map.getBounds();
        let next = spacing / 2;

        for (let i = 1; i < path.length; i++) {
            const from = projection.containerPointFromCoords(path[i - 1]);
            const to = projection.containerPointFromCoords(path[i]);
            const dx = to.x - from.x;
            const dy = to.y - from.y;
            const length = Math.hypot(dx, dy);

            if (length === 0) continue;

            const angle = Math.atan2(dy, dx);

            while (next < length) {
                const ratio = next / length;
                const pixel = new kakao.maps.Point(
                    from.x + dx * ratio,
                    from.y + dy * ratio,
                );
                const position = projection.coordsFromContainerPoint(pixel);
                next += spacing;

                if (!bounds.contain(position)) continue;

                const icon = document.createElement("span");
                icon.setAttribute("aria-hidden", "true");
                Object.assign(icon.style, {
                    display: "block",
                    width: "6px",
                    height: "6px",
                    backgroundColor: "#ffffff",
                    clipPath: "polygon(0 0, 100% 50%, 0 100%, 28% 50%)",
                    transform: `rotate(${angle}rad)`,
                    pointerEvents: "none",
                });

                const routePosition = i - 1 + ratio;
                icon.style.visibility = routePosition < walkedPosition ? "hidden" : "visible";
                const overlay = new kakao.maps.CustomOverlay({
                    map,
                    position,
                    content: icon,
                    xAnchor: 0.5,
                    yAnchor: 0.5,
                });
                arrows.push({ overlay, icon, position: routePosition });
            }

            next -= length;
        }
    }

    drawArrows();
    kakao.maps.event.addListener(map, "idle", drawArrows);

    return {
        showAheadOf(position: number) {
            walkedPosition = position;
            for (const arrow of arrows) {
                arrow.icon.style.visibility = arrow.position < position ? "hidden" : "visible";
            }
        },
        remove() {
            kakao.maps.event.removeListener(map, "idle", drawArrows);
            clearArrows();
        },
    };
}
