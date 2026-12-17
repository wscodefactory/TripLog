import { routeColors } from "../map/routeLines.ts";
import type { TransitStep } from "./TransitRouteMap";

// 카카오 응답의 숫자 호선명에는 도시 이름이 없어 승차 지점으로 구분해요.
const metroColors: Record<string, string[]> = {
    수도권: ["#0052a4", "#00a84d", "#ef7c1c", "#00a5de", "#996cac", "#cd7c2f", "#747f00", "#e6186c", "#bdb092"],
    부산: ["#f06a00", "#81bf48", "#bb8c00", "#217dcb"],
    대구: ["#d93f5c", "#00aa80", "#ffb100"],
    대전: ["#007448"],
    광주: ["#009088"],
    인천: ["#7ca8d5", "#ed8b00"],
};

const railColors: Record<string, string> = {
    경의중앙선: "#77c4a3", 공항철도: "#0090d2", 경춘선: "#0c8e72",
    수인분당선: "#f5a200", 분당선: "#f5a200", 신분당선: "#d4003b",
    경강선: "#003da5", 서해선: "#8fc31f", 의정부경전철: "#fda600",
    에버라인: "#6fb245", 용인경전철: "#6fb245", 우이신설선: "#b7c452",
    신림선: "#6789ca", 김포골드라인: "#ad8605", GTXA: "#9a6292",
    부산김해경전철: "#8652a1", 동해선: "#003da5", 대경선: "#0066b3",
};

const blue = "#3164d9";
const green = "#339b35";
const red = "#e13235";
const busColors: Record<string, string> = {
    간선: blue, 좌석: blue, 지선: green, 마을: green, 일반: green,
    광역: red, 직행: red, 직행좌석: red, 급행: red, 순환: "#f5b800", 공항: "#6395b8",
};

function region(point?: [number, number]) {
    if (!point) return undefined;
    const [lon, lat] = point;
    if (lat >= 34.9 && lat <= 35.6 && lon >= 128.7 && lon <= 129.4) return "부산";
    if (lat >= 35.65 && lat <= 36.1 && lon >= 128.3 && lon <= 129) return "대구";
    if (lat >= 36.15 && lat <= 36.55 && lon >= 127.2 && lon <= 127.6) return "대전";
    if (lat >= 35 && lat <= 35.35 && lon >= 126.6 && lon <= 127.1) return "광주";
    if (lat >= 36.7 && lat <= 38.3 && lon >= 126.3 && lon <= 127.9) return "수도권";
}

// 같은 구간에 여러 승차 후보가 있으면 지도는 첫 추천 노선을 기준으로 그려요.
export function transitColor(step: TransitStep, vehicle = step.properties.vehicles?.[0]) {
    if (step.properties.type === "WALKING") return routeColors.walking;
    if (!vehicle) return routeColors.transit;
    const area = region(step.path?.points?.[0]);
    const name = vehicle.name.replace(/[\s·-]/g, "").toUpperCase();
    if (step.properties.type === "BUS") {
        const type = vehicle.type?.replace(/버스$/, "") ?? "";
        // 경기버스정보에서 3002번 등 시외버스에 사용하는 노선 아이콘 색상이에요.
        if (area === "수도권" && type === "시외") return "#d7559f";
        if (area === "부산" && (type === "급행" || type === "좌석")) return "#ed7117";
        if (area === "대전" && type === "외곽") return green;
        if ((area === "부산" || area === "대전") && type === "일반") return blue;
        return busColors[type] ?? routeColors.transit;
    }
    const line = /^(서울|수도권|인천|부산|대구|대전|광주)?(\d+)호선/.exec(name);
    if (!line) return railColors[name] ?? routeColors.transit;
    const city = line[1] === "서울" ? "수도권" : line[1] || area;
    return metroColors[city ?? ""]?.[Number(line[2]) - 1] ?? routeColors.transit;
}
