// 시·도 단위로 확인할 수 있는 이름만 묶어요. 시·군·구나 자유 입력 지역은 그대로 사용해요.
const namesByRegion = {
    서울: ["서울특별시", "서울시"],
    부산: ["부산광역시", "부산시"],
    대구: ["대구광역시", "대구시"],
    인천: ["인천광역시", "인천시"],
    대전: ["대전광역시", "대전시"],
    울산: ["울산광역시", "울산시"],
    세종: ["세종특별자치시", "세종시"],
    경기: ["경기도"],
    강원: ["강원특별자치도", "강원도"],
    충북: ["충청북도"],
    충남: ["충청남도"],
    전북: ["전북특별자치도", "전라북도"],
    전남: ["전라남도", "전남광주통합특별시", "광주", "광주광역시"],
    경북: ["경상북도"],
    경남: ["경상남도"],
    제주: ["제주특별자치도", "제주도"],
};

export const regionOptions = Object.keys(namesByRegion).sort((a, b) => a.localeCompare(b, "ko"));

const shortNames = new Map();
for (const [short, aliases] of Object.entries(namesByRegion)) {
    for (const alias of aliases) shortNames.set(alias, short);
}

export function shortRegionName(value) {
    return shortNames.get(value) ?? value;
}

export function regionNamesForFilter(value) {
    const short = shortRegionName(value);
    return Object.hasOwn(namesByRegion, short) ? [short, ...namesByRegion[short]] : [value];
}
