// 지도, 범례, 이동 단계에서 같은 색을 사용해요.
export const routeColors = {
    walking: "#0054d8",
    walked: "#526078",
    transit: "#526078",
    driving: "#0054d8",
};

export function routePin(
    map: kakao.maps.Map, position: kakao.maps.LatLng, label: string,
    end = false, place?: string, placement: "above" | "below" = "above",
) {
    const pin = document.createElement("span");
    pin.className = end ? "route-pin destination" : "route-pin";
    pin.classList.toggle("below", placement === "below");
    pin.textContent = label;
    pin.title = place ? `${label} · ${place}` : label;
    pin.setAttribute("aria-label", pin.title);
    return new kakao.maps.CustomOverlay({
        map, position, content: pin, xAnchor: 0.5, yAnchor: placement === "below" ? 0 : 1, zIndex: 3,
    });
}

// 지도 바탕이나 다른 구간과 만나는 곳에서도 경계가 보이도록 흰 선을 먼저 그려요.
export function routeLines(
    map: kakao.maps.Map,
    path: kakao.maps.LatLng[],
    color: string,
    dashed = false,
    layer = 0,
) {
    const width = dashed ? 6 : 8;
    return [
        new kakao.maps.Polyline({
            map, path, strokeWeight: width + 4, strokeColor: "#ffffff",
            strokeOpacity: 0.96, zIndex: layer,
        }),
        new kakao.maps.Polyline({
            map, path, strokeWeight: width, strokeColor: color,
            strokeStyle: dashed ? "shortdash" : "solid", strokeOpacity: 1, zIndex: layer + 1,
        }),
    ];
}
