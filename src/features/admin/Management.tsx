import { useState } from "react";
import "../../style/admin/management.css";
import Reports from "./Reports";
import AttractionPage from "../attractions/AttractionPage";
import RestaurantList from "../restaurants/RestaurantList";
import PlaceCategorySelector, { type PlaceCategory } from "../../components/place/PlaceCategorySelector";

export default function Management() {
    const [category, setCategory] = useState<PlaceCategory>(() =>
        sessionStorage.getItem("triplog-place-category") === "restaurants"
            ? "restaurants"
            : "attractions",
    );
    return (
        <>
            <div className="page-heading">
                <small className="kicker">TRIPLOG ADMIN</small>
                <h1>장소 관리</h1>
            </div>
            <Reports />
            <div className="place-management">
                <PlaceCategorySelector
                    category={category}
                    onChange={next => {
                        setCategory(next);
                        sessionStorage.setItem("triplog-place-category", next);
                    }}
                />
                {category === "attractions" ? <AttractionPage /> : <RestaurantList />}
            </div>
        </>
    );
}
