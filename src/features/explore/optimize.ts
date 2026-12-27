import type { Stop } from "./schedule.ts";
import { distanceMeters } from "./distance.ts";

export function lengthMeters(points: Stop[]) {
    return points.reduce((sum,p,i)=>sum+(i ? distanceMeters(points[i-1],p) : 0),0);
}

// 첫 장소와 마지막 방문 지점까지는 고정하고, 남은 경로의 끝은 자유롭게 둬요.
export function shorterRoute(points: Stop[], visited: string[]) {
    const locked = Math.max(0,points.findLastIndex(p=>visited.includes(p.key)));
    const order = points.slice(0,locked+1);
    const left = points.slice(locked+1);
    while (left.length) {
        const from = order[order.length-1];
        let closest = 0;
        let best = Infinity;
        for (let i=0;i<left.length;i++) {
            const d = distanceMeters(from,left[i]);
            if (d<best) {best=d;closest=i;}
        }
        order.push(...left.splice(closest,1));
    }
    const next = lengthMeters(points) <= lengthMeters(order) ? points.slice() : order;
    // 짧은 코스는 교차하는 구간도 2-opt로 줄여요.
    if (next.length<=150) for (let pass=0;pass<4;pass++) {
        let changed=false;
        for(let i=locked+1;i<next.length-1;i++) for(let j=i+1;j<next.length;j++) {
            const a=next[i-1], b=next[i], c=next[j], d=next[j+1];
            const oldLength=distanceMeters(a,b)+(d ? distanceMeters(c,d) : 0);
            const newLength=distanceMeters(a,c)+(d ? distanceMeters(b,d) : 0);
            if (newLength+0.1 < oldLength) {
                next.splice(i,j-i+1,...next.slice(i,j+1).reverse());
                changed=true;
            }
        }
        if (!changed) break;
    }
    return next;
}
