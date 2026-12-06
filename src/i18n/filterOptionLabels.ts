import type { Language } from "./translations";

// 등록 폼의 지역과 세부 종류는 자유 입력이므로 저장된 값은 그대로 두고 표시만 번역해요.
const labels: Record<string, { en: string; ja: string }> = {
    서울: { en: "Seoul", ja: "ソウル" },
    부산: { en: "Busan", ja: "釜山" },
    대구: { en: "Daegu", ja: "大邱" },
    인천: { en: "Incheon", ja: "仁川" },
    광주: { en: "Gwangju", ja: "光州" },
    대전: { en: "Daejeon", ja: "大田" },
    울산: { en: "Ulsan", ja: "蔚山" },
    세종: { en: "Sejong", ja: "世宗" },
    경기: { en: "Gyeonggi", ja: "京畿" },
    강원: { en: "Gangwon", ja: "江原" },
    충북: { en: "North Chungcheong", ja: "忠清北道" },
    충남: { en: "South Chungcheong", ja: "忠清南道" },
    전북: { en: "North Jeolla", ja: "全北" },
    전남: { en: "South Jeolla", ja: "全羅南道" },
    경북: { en: "North Gyeongsang", ja: "慶尚北道" },
    경남: { en: "South Gyeongsang", ja: "慶尚南道" },
    제주: { en: "Jeju", ja: "済州" },
    궁궐: { en: "Palace", ja: "宮殿" },
    공원: { en: "Park", ja: "公園" },
    박물관: { en: "Museum", ja: "博物館" },
    미술관: { en: "Art museum", ja: "美術館" },
    전통시장: { en: "Traditional market", ja: "伝統市場" },
    전망대: { en: "Observatory", ja: "展望台" },
    한식: { en: "Korean cuisine", ja: "韓国料理" },
    중식: { en: "Chinese cuisine", ja: "中華料理" },
    일식: { en: "Japanese cuisine", ja: "日本料理" },
    양식: { en: "Western cuisine", ja: "洋食" },
    분식: { en: "Korean snack food", ja: "韓国の軽食" },
    카페: { en: "Café", ja: "カフェ" },
};

const regionAliases = new Map(Object.entries({
    서울특별시: "서울", 부산광역시: "부산", 대구광역시: "대구", 인천광역시: "인천",
    광주광역시: "광주", 대전광역시: "대전", 울산광역시: "울산", 세종특별자치시: "세종",
    경기도: "경기", 강원도: "강원", 강원특별자치도: "강원", 충청북도: "충북", 충청남도: "충남",
    전라북도: "전북", 전북특별자치도: "전북", 전라남도: "전남", 경상북도: "경북",
    경상남도: "경남", 제주도: "제주", 제주특별자치도: "제주",
}));

export function filterOptionLabel(value: string, language: Language) {
    const key = regionAliases.get(value) ?? value;
    return language !== "ko" && Object.hasOwn(labels, key) ? labels[key][language] : value;
}
