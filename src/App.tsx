import { useRef, useState } from "react";
import { RouteDestinationContext } from "./features/routes/RouteDestinationContext";
import type { RoutePoint } from "./features/routes/RoutePointSearch";
import AdminAccount from "./features/auth/AdminAccount";
import AttractionPage from "./features/attractions/AttractionPage";
import RestaurantList from "./features/restaurants/RestaurantList";
import RouteSearchForm from "./features/routes/RouteSearchForm";

// type PlaceCategory = "attractions" | "restaurants";
import PlaceCategorySelector, { type PlaceCategory } from "./components/place/PlaceCategorySelector";

export default function App() {
    // const [category, setCategory] = useState<PlaceCategory>("attractions");
    const [category, setCategory] = useState<PlaceCategory>(() => {
        const savedCategory = sessionStorage.getItem("triplog-place-category");
        return savedCategory === "restaurants" ? "restaurants" : "attractions";
    });

    const [destination, setDestination] = useState<RoutePoint | null>(null);
    const [destinationRevision, setDestinationRevision] = useState(0);
    const routeHeading = useRef<HTMLHeadingElement>(null);

    function chooseDestination(place: RoutePoint) {
        setDestination(place);
        setDestinationRevision(previous => previous + 1);
        routeHeading.current?.focus();
        routeHeading.current?.scrollIntoView({ block: "start" });
    }

    function handleCategoryChange(nextCategory: PlaceCategory) {
        setCategory(nextCategory);
        sessionStorage.setItem("triplog-place-category", nextCategory);
    }

    return (
        <main>
            <AdminAccount />
            <RouteSearchForm
                headingRef={routeHeading}
                end={destination}
                onEndChange={setDestination}
                destinationRevision={destinationRevision}
            />

            {/* <fieldset>
                <legend>장소 선택</legend>

                <label>
                    <input
                        type="radio"
                        name="placeCategory"
                        checked={category === "attractions"}
                        // onChange={() => setCategory("attractions")}
                        onChange={() => handleCategoryChange("attractions")}
                    />
                    관광지
                </label>

                <label>
                    <input
                        type="radio"
                        name="placeCategory"
                        checked={category === "restaurants"}
                        // onChange={() => setCategory("restaurants")}
                        onChange={() => handleCategoryChange("restaurants")}
                    />
                    맛집
                </label>
            </fieldset> */}
            <PlaceCategorySelector
                category={category}
                onChange={handleCategoryChange}
            />

            <RouteDestinationContext.Provider value={chooseDestination}>
                <div hidden={category !== "attractions"}>
                    <AttractionPage />
                </div>
                <div hidden={category !== "restaurants"}>
                    <RestaurantList />
                </div>
            </RouteDestinationContext.Provider>
        </main>
    );
}
