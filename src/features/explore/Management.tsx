import { useState } from "react";
import { Icon } from "./Icons";
import AttractionPage from "../attractions/AttractionPage";
import RestaurantList from "../restaurants/RestaurantList";
import PlaceCategorySelector, { type PlaceCategory } from "../../components/place/PlaceCategorySelector";

export default function Management({ isAdmin }: { isAdmin: boolean }) {
    const [category, setCategory] = useState<PlaceCategory>(() => sessionStorage.getItem("triplog-place-category") === "restaurants" ? "restaurants" : "attractions");
    return <><div className="page-heading"><small className="kicker">TRIPLOG ADMIN</small><h1>장소 관리</h1></div>
        {isAdmin ? <div className="panel"><PlaceCategorySelector category={category} onChange={next => { setCategory(next); sessionStorage.setItem("triplog-place-category", next); }}/>
            {category === "attractions" ? <AttractionPage/> : <RestaurantList/>}</div> :
            <div className="empty"><Icon name="lock"/><p>장소를 관리하려면 관리자 계정으로 로그인해 주세요.</p><a className="pill" href="#account">계정 열기</a></div>}
    </>;
}
