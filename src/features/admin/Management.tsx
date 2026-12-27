import { useState } from "react";
import "../../style/admin/management.css";
import { useLanguage } from "../../i18n/useLanguage";
import { HistoryNotice } from "../history/SearchHistoryProvider";
import { useSearchHistory } from "../history/useSearchHistory";
import Trash from "./Trash";
import QualityCheck from "./QualityCheck";
import Popularity from "./Popularity";
import ActivityLog from "./ActivityLog";
import Batch from "./BulkEditor";
import Reports from "./Reports";
import AttractionPage from "../attractions/AttractionPage";
import RestaurantList from "../restaurants/RestaurantList";
import PlaceCategorySelector, { type PlaceCategory } from "../../components/place/PlaceCategorySelector";

export default function Management() {
    const { t } = useLanguage();
    const { admin_place_category, dispatch, status } = useSearchHistory();
    // 다른 기기에서 탭을 바꿔도 작성 중인 폼은 직접 전환할 때까지 유지해요.
    const [editingCategory, setEditingCategory] = useState<PlaceCategory | null>(null);
    const [focus,setFocus]=useState<{id:number;kind:PlaceCategory;revision:number} | null>(null);
    const category = editingCategory ?? admin_place_category ?? "attractions";
    if (status === "loading") return <p role="status">{t("pageLoading")}</p>;

    return (
        <>
            <div className="page-heading">
                <small className="kicker">TRIPLOG ADMIN</small>
                <h1>장소 관리</h1>
            </div>
            <Popularity />
            <Reports />
            <Batch />
            <ActivityLog />
            <Trash />
            <QualityCheck edit={(kind,id)=>{
                if(editingCategory && !confirm("수정 화면을 전환할까요? 저장하지 않은 입력 내용은 사라져요."))return;
                setEditingCategory(kind);
                setFocus(prev=>({kind,id,revision:(prev?.revision ?? 0)+1}));
                dispatch({type:"setAdminCategory",category:kind});
                document.querySelector(".place-management")?.scrollIntoView({block:"start"});
            }}/>
            <div className="place-management">
                <HistoryNotice />
                <PlaceCategorySelector
                    category={category}
                    onChange={next => {
                        setFocus(null);
                        setEditingCategory(null);
                        dispatch({ type: "setAdminCategory", category: next });
                    }}
                />
                <div key={focus?.revision ?? 0} onChangeCapture={() => setEditingCategory(category)}>
                    {category === "attractions" ? <AttractionPage initialId={focus?.id} /> : <RestaurantList initialId={focus?.id} />}
                </div>
            </div>
        </>
    );
}
