import { distanceMeters } from "../utils/distanceMeters.js";
import { getBuildingDoors } from "./overpassService.js";

const facilityCategory =
    /(?:^| > )(?:기차역|지하철,전철|버스터미널|공항|공원|고궁|궁궐|대학교|종합병원|전시관|경기장|박물관)(?: > |$)/;
const facilityName = /(?:역|터미널|공항|공원|대학교|종합병원|경기장|박물관|궁)$/u;
const gateSuffix =
    /^(?:(?:제?\d+번?|동부|서부|남부|북부|동쪽|서쪽|남쪽|북쪽|주|부|중앙)?(?:출입구|입출구|입구|출구)|(?:정|후|동|서|남|북)문)\d*$/u;
const entranceRadius = 800;
const seoulStationFrontDoor = 3390511097;

async function getNamedGates(end) {
    const key = process.env.KAKAO_REST_API_KEY?.trim();
    if (!key) return [];
    const url = new URL("https://dapi.kakao.com/v2/local/search/keyword.json");
    url.search = new URLSearchParams({
        query: end.name + (end.category?.includes("지하철,전철") ? " 출구" : " 출입구"),
        x: String(end.longitude),
        y: String(end.latitude),
        radius: String(entranceRadius),
    });
    const response = await fetch(url, {
        headers: { Authorization: `KakaoAK ${key}` },
        signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) return [];
    const { documents } = await response.json();
    const base = end.name.replace(/\s/g, "");
    return documents
        .filter(place => {
            const name = place.place_name.replace(/\s/g, "");
            const suffix = name.slice(base.length);
            return (
                /(?:입출구|출입구|지하철출구|지하철역출구)$/.test(place.category_name) &&
                name.startsWith(base) &&
                gateSuffix.test(suffix) &&
                (!/출구\d*$/.test(suffix) ||
                    suffix.includes("입출구") ||
                    end.category?.includes("지하철,전철"))
            );
        })
        .map(place => ({
            name: place.place_name,
            latitude: Number(place.y),
            longitude: Number(place.x),
            walkingEntrance: true,
        }));
}

export async function getWalkingEntrances(end) {
    if (typeof end.name !== "string" || !end.name.trim() || end.name.length > 100 || end.walkingEntrance)
        return [];
    if (end.category != null && typeof end.category !== "string") return [];
    if (end.category ? !facilityCategory.test(end.category) : !facilityName.test(end.name)) return [];
    if (/(?:출구|입구|입출구|출입구|정문|후문)\s*\d*$/.test(end.name)) return [];

    const [doors, gates] = await Promise.allSettled([getBuildingDoors(end), getNamedGates(end)]);
    const entrances =
        doors.status === "fulfilled"
            ? doors.value.map(({ id, tags, lat, lon }) => {
                  const defaultName = id === seoulStationFrontDoor ? "정면 출입구" : "출입구";
                  const doorName = tags.name ?? defaultName;
                  const reference = tags.ref ? ` ${tags.ref}` : "";
                  return {
                      name: `${end.name} ${doorName}${reference}`,
                      osmNodeId: String(id),
                      latitude: lat,
                      longitude: lon,
                      walkingEntrance: true,
                  };
              })
            : [];
    if (gates.status === "fulfilled") entrances.push(...gates.value);
    const center = { lat: end.latitude, lon: end.longitude };
    return entrances.filter(
        point => distanceMeters(center, { lat: point.latitude, lon: point.longitude }) <= entranceRadius,
    );
}
