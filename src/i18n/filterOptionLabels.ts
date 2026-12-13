import type { Language } from "./translations";
import { shortRegionName } from "../../shared/regions.js";

// 시·도 이름과 세부 종류에 사용할 영어·일본어 표기예요.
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
    "자연·경관": { en: "Nature and scenery", ja: "自然・景観" },
    "공원·정원": { en: "Parks and gardens", ja: "公園・庭園" },
    "역사·유산": { en: "History and heritage", ja: "歴史・文化遺産" },
    "문화·예술": { en: "Culture and arts", ja: "文化・芸術" },
    "체험·레저": { en: "Activities and leisure", ja: "体験・レジャー" },
    "테마파크·동물원": { en: "Theme parks and zoos", ja: "テーマパーク・動物園" },
    "시장·거리": { en: "Markets and streets", ja: "市場・街歩き" },
    "전망대·랜드마크": { en: "Viewpoints and landmarks", ja: "展望台・ランドマーク" },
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
    기타: { en: "Other", ja: "その他" },
    카페: { en: "Café", ja: "カフェ" },
};

export function filterOptionLabel(value: string, language: Language) {
    const key = shortRegionName(value);
    return language !== "ko" && Object.hasOwn(labels, key) ? labels[key][language] : key;
}
