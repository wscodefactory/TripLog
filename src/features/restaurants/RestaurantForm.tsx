import PlaceEditorFields from "../../components/place/PlaceEditorFields";
import { useState, type FormEvent } from "react";
// import type { Restaurant } from "./RestaurantList";
import { weekdays, type BusinessHours, type ClosureRule, type Restaurant } from "./Restaurant";
import { savePlaceWithPhoto } from "../../utils/place/uploadPlacePhoto";

type RestaurantFormProps = {
    token: string;
    // onCreated: (restaurant: Restaurant) => void;
    initialRestaurant: Restaurant | null;
    onSaved: (restaurant: Restaurant) => void;
};

function readFormHours(formData: FormData, previous: BusinessHours | null) {
    const hours: BusinessHours = { ...previous };
    let changed = false;
    const closedDates = formData.get("hours_closed_dates");
    if (typeof closedDates === "string") {
        const dates = closedDates.split(",").map(value => value.trim()).filter(Boolean).sort();
        if (JSON.stringify(dates) !== JSON.stringify(previous?.closed_dates ?? [])) {
            if (dates.length) hours.closed_dates = dates;
            else delete hours.closed_dates;
            changed = true;
        }
    }
    const closures = formData.get("hours_closures");
    if (typeof closures === "string") {
        const rules = (JSON.parse(closures) as ClosureRule[]).map((rule, index) =>
            rule.type === "biweekly"
                ? { ...rule, anchor: String(formData.get(`closure_anchor_${index}`) ?? "") }
                : rule,
        );
        if (JSON.stringify(rules) !== JSON.stringify(previous?.closures ?? [])) {
            if (rules.length) hours.closures = rules;
            else delete hours.closures;
            changed = true;
        }
    }

    for (const { key } of weekdays) {
        const status = formData.get(`hours_${key}_status`);
        const saved = previous?.[key];

        if (status === "unregistered" && saved) {
            delete hours[key];
            changed = true;
        } else if (status === "closed" && saved?.closed !== true) {
            hours[key] = { closed: true };
            changed = true;
        } else if (status === "open" || status === "allDay") {
            const open = status === "allDay" ? "00:00" : String(formData.get(`hours_${key}_open`) ?? "");
            const close =
                status === "allDay" ? "24:00" : String(formData.get(`hours_${key}_close`) ?? "");
            const breakStart = String(formData.get(`hours_${key}_break_start`) ?? "");
            const breakEnd = String(formData.get(`hours_${key}_break_end`) ?? "");
            const lastOrder = String(formData.get(`hours_${key}_last_order`) ?? "");

            if (
                saved?.closed === false &&
                saved.open === open &&
                saved.close === close &&
                (saved.break_start ?? "") === breakStart &&
                (saved.break_end ?? "") === breakEnd &&
                (saved.last_order ?? "") === lastOrder
            ) {
                continue;
            }

            // const priorHours = saved?.closed === false ? saved : {};
            // hours[key] = { ...priorHours, closed: false, open, close };
            hours[key] = {
                closed: false,
                open,
                close,
                ...(breakStart && { break_start: breakStart }),
                ...(breakEnd && { break_end: breakEnd }),
                ...(lastOrder && { last_order: lastOrder }),
            };
            changed = true;
        }
    }

    if (!changed) return undefined;
    return Object.keys(hours).length ? hours : null;
}

// export default function RestaurantForm({ token, onCreated }: RestaurantFormProps) {
export default function RestaurantForm({ token, initialRestaurant, onSaved }: RestaurantFormProps) {
    const [isSaving, setIsSaving] = useState(false);
    const [message, setMessage] = useState("");

    async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<true | undefined> {
        event.preventDefault();
        if (isSaving) return;

        const form = event.currentTarget;
        const formData = new FormData(form);
        const name = String(formData.get("name") ?? "").trim();

        if (!name) {
            setMessage("식당 이름을 입력하세요.");
            return;
        }

        const restaurant = {
            name,
            address: String(formData.get("address") ?? "").trim() || null,
            region: String(formData.get("region") ?? "").trim() || null,
            food_category: String(formData.get("food_category") ?? "").trim(),
            phone: String(formData.get("phone") ?? "").trim() || null,
            business_hours: readFormHours(formData, initialRestaurant?.business_hours ?? null),
            description: String(formData.get("description") ?? "").trim() || null,
            image_url: initialRestaurant?.image_url ?? null,
            previous_image_urls: initialRestaurant?.image_urls,
        };

        setIsSaving(true);
        setMessage("");

        try {
            const url = initialRestaurant
                ? `/api/restaurants/${initialRestaurant.id}`
                : "/api/restaurants";
            const result: Restaurant & { warning?: string } = await savePlaceWithPhoto(
                url,
                initialRestaurant ? "PUT" : "POST",
                token,
                restaurant,
                formData,
            );

            // onCreated(result);
            // form.reset();
            // setMessage(`${result.name} 등록을 완료했습니다.`);

            onSaved(result);
            if (!initialRestaurant) {
                form.reset();
            }

            setMessage(
                result.warning ??
                    (initialRestaurant ? "맛집 정보를 수정했어요." : "새 맛집을 등록했어요."),
            );
            return true;
        } catch (err) {
            setMessage(err instanceof Error ? err.message : "맛집 정보를 저장하지 못했어요.");
        } finally {
            setIsSaving(false);
        }
    }

    return (
        <PlaceEditorFields
            kind="restaurants"
            place={initialRestaurant}
            isSaving={isSaving}
            message={message}
            onSubmit={handleSubmit}
        />
    );
}
