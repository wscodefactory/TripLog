# TripLog

서울의 관광지와 맛집을 찾고, 다녀온 곳을 지도에 기록하는 React·TypeScript 프로토타입입니다.

## 실행

```powershell
npm.cmd install
npm.cmd run dev
npm.cmd run build
```

로그인 화면에서 여행자와 관리자 역할을 바로 체험할 수 있습니다. 회원가입, 리뷰, 저장장소, 여행기록, 관리자 변경 내역은 현재 브라우저에 저장됩니다. 여러 계정으로 확인할 때는 테스트용 사용자 정보를 사용하세요.

## 수정 위치

| 기능 | 경로 |
| --- | --- |
| 화면 전환과 로그인 상태 | `src/App.tsx`, `src/lib/router.ts` |
| 공통 레이아웃과 스타일 | `src/layout/`, `src/components/`, `src/index.css` |
| 홈, 검색, 장소 카드, 저장장소 | `src/features/explore/` |
| 장소 상세와 리뷰 | `src/features/details/`, `src/features/reviews/` |
| 회원가입, 로그인, 계정 복구 | `src/features/account/` |
| 장소 목록, 등록, 수정, 삭제 | `src/features/admin/` |
| 최단거리 탐색과 도착정보 | `src/features/directions/` |
| 지도, 방문 사진, 순서 정렬 | `src/features/map/`, `src/features/journal/` |
| 서울 예시 장소와 브라우저 저장 | `src/data/places.ts`, `src/lib/tripStore.ts` |

## 프로토타입에서 확인할 수 있는 범위

- 비밀번호 복구는 확인 화면에 체험 링크를 표시합니다. 해당 브라우저에서 15분 이내에 한 번 사용할 수 있습니다. 실제 이메일 인증 및 발송과 계정 권한 검증은 서버 연동이 필요합니다.
- 길찾기는 서울 도심의 예시 역과 장소를 연결한 그래프에서 다익스트라 알고리즘으로 거리 합이 가장 짧은 경로를 찾습니다. 실시간 도착정보는 연동 주소를 설정한 경우에 조회합니다.
- 지도는 [OpenStreetMap](https://www.openstreetmap.org/copyright)을 사용합니다. 지도 배경에 접속할 수 없는 경우에도 간이 지도에 핀과 경로를 표시합니다.
- 여행기록 사진은 JPG, PNG, WEBP 중 12MB 이하를 지원하며, 브라우저 저장 공간을 고려해 긴 변 1,200px 이내의 JPEG로 보관합니다.
- 배포 시 `/place/…`, `/reset-password`, `/admin`처럼 화면 주소로 직접 접근할 수 있도록 정적 호스트에서 `index.html`을 SPA fallback으로 설정합니다.

## 교통 연동

`VITE_SEOUL_TRANSIT_ENDPOINT`에 같은 출처의 API 경로 또는 브라우저에서 호출할 수 있는 HTTPS 주소를 설정합니다. 프론트엔드는 해당 주소에 `station`, `from`, `to`, `fromLat`, `fromLng`, `toLat`, `toLng`를 쿼리 매개변수로 전달합니다. 공급자 인증키는 연동 서버에서 관리합니다.

응답은 `arrivals: { line, direction, message }[]`와 선택적인 `route: { points, edges, distance }`를 받습니다. `points`는 `{ id, name, coordinates: { lat, lng } }` 배열이고, `edges`는 `{ from, to, meters, label }` 배열입니다. `distance`와 `meters`의 단위는 미터입니다. 경로 응답이 없으면 예시 그래프로 계산한 경로를 계속 보여줍니다.

- [서울시 지하철 실시간 도착정보](https://data.seoul.go.kr/dataList/OA-12764/A/1/datasetView.do)
- [서울시 버스 도착정보 조회](https://data.seoul.go.kr/dataList/OA-1091/F/1/datasetView.do)
- [서울교통공사 최단경로이동정보](https://www.data.go.kr/data/15143842/openapi.do)

### 최단거리 계산

역과 장소를 정점으로, 이동 구간을 미터 단위 양방향 간선으로 표현합니다. 출발지에서부터 아직 처리하지 않은 정점 중 누적 거리가 가장 짧은 정점을 고르고, 인접 구간을 거치면 더 짧아지는 정점의 거리와 직전 구간을 갱신합니다.

```text
출발지 거리 ← 0
아직 처리하지 않은 정점 중 거리가 가장 짧은 정점을 선택
  목적지에 도달했거나 도달할 수 있는 정점이 없으면 종료
  이웃마다 현재 거리와 구간 거리의 합이 더 작으면 거리와 직전 구간 갱신
목적지에서 직전 구간을 역추적해 출발지부터의 경로를 복원
```

정점 V개, 간선 E개일 때 시간은 O(V² + E), 추가 공간은 O(V + E)입니다. 예시 그래프의 시청역 → 경복궁 결과는 광화문역과 경복궁역을 거쳐 2.07km입니다. 로컬 Node.js 24에서 같은 탐색을 2,000번 실행하는 데 약 21ms가 걸렸습니다. 구현은 [routeGraph.ts](./src/features/directions/routeGraph.ts)에 있습니다.

## 사진

Figma 참고 프로젝트에 포함된 이미지를 사용했습니다. 장소 카드의 일부 사진은 분위기를 보여주는 예시 이미지입니다. 출처는 [사진 크레딧](./public/images/CREDITS.md)에서 확인할 수 있습니다.
