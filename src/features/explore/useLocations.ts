import { useEffect, useState } from "react";
import { shortRegionName } from "../../../shared/regions.js";
import type { Place } from "./catalog";

export type AddressPoint = Pick<Place, "latitude" | "longitude" | "address">;
type Point = {latitude: number; longitude: number};
type Geocoder = kakao.maps.services.Geocoder;

function resolvePoint(geo: Geocoder, address: string) {
    return new Promise<Point | null>(resolve => {
        const timer = window.setTimeout(() => resolve(null), 5000);
        geo.addressSearch(address, rows => {
            clearTimeout(timer);
            const row = rows?.length === 1 ? rows[0] : null;
            resolve(row && (row.address_type === "ROAD_ADDR" || row.address_type === "REGION_ADDR")
                ? {latitude: Number(row.y), longitude: Number(row.x)} : null);
        });
    });
}

// 현재 위치와 반경 경계의 행정구역을 먼저 조회해 전국 주소를 모두 요청하지 않아요.
async function districts(geo: Geocoder, center: Point) {
    const names = new Set<string>();
    await Promise.all(Array.from({length: 13}, (_, i) => new Promise<void>(done => {
        const angle = i * Math.PI / 6;
        const r = i ? 0.027 : 0;
        const timer = window.setTimeout(done, 4000);
        geo.coord2RegionCode(center.longitude + r * Math.sin(angle) / Math.cos(center.latitude * Math.PI / 180),
            center.latitude + r * Math.cos(angle), rows => {
                clearTimeout(timer);
                for (const row of rows ?? []) {
                    names.add(shortRegionName(row.region_1depth_name) + " " + row.region_2depth_name.split(" ")[0]);
                }
                done();
            });
    })));
    return names;
}

// 조회 결과는 현재 화면에서만 사용해요. 코스에는 장소 ID만 저장해요.
export function useLocations(places: AddressPoint[], enabled: boolean, center?: Point | null) {
    const [points, setPoints] = useState<Record<string,Point>>({});
    const [busy, setBusy] = useState(() => enabled && places.some(p => p.latitude == null && !!p.address) && typeof kakao !== "undefined");
    const [failed, setFailed] = useState(false);
    const addresses = JSON.stringify(enabled ? [...new Set(places.flatMap(p =>
        p.latitude == null && p.address ? [p.address] : []))].sort() : []);
    const [request, setRequest] = useState({addresses, center});
    const hasMaps = typeof kakao !== "undefined" && !!kakao.maps;
    if (request.addresses !== addresses || request.center !== center) {
        setRequest({addresses,center});
        setPoints({});
        setFailed(!hasMaps && addresses !== "[]");
        setBusy(hasMaps && addresses !== "[]");
    }
    useEffect(() => {
        if (addresses === "[]") return;
        const maps = typeof kakao === "undefined" ? null : kakao.maps;
        if (!maps) return;
        let cancelled = false;
        const timer = window.setTimeout(() => {
            if (!cancelled) { setFailed(true); setBusy(false); cancelled = true; }
        }, 45000);
        maps.load(async () => {
            if (cancelled) return;
            try {
                const geo = new maps.services.Geocoder();
                const regions = center ? await districts(geo, center) : null;
                if (regions?.size === 0) throw new Error();
                const queue: string[] = JSON.parse(addresses);
                const pending = queue.filter(address => {
                    const [province, city] = address.trim().split(/\s+/);
                    return !regions || regions.has(shortRegionName(province) + " " + city) ||
                        regions.has(shortRegionName(province) + " ");
                });
                async function work() {
                    while (!cancelled && pending.length) {
                        const address = pending.shift()!;
                        const point = await resolvePoint(geo, address);
                        if (cancelled) return;
                        if (point) setPoints(previous => ({...previous, [address]: point}));
                        else setFailed(true);
                        await new Promise(done => setTimeout(done, 100));
                    }
                }
                await Promise.all([work(),work(),work()]);
            } catch { if (!cancelled) setFailed(true); }
            finally { clearTimeout(timer); if (!cancelled) setBusy(false); }
        });
        return () => { cancelled = true; clearTimeout(timer); };
    }, [addresses, center]);
    function locate<T extends AddressPoint>(p: T): T {
        const point = p.address && points[p.address];
        return point && p.latitude == null ? {...p, ...point} : p;
    }
    return {locate, busy, failed};
}
