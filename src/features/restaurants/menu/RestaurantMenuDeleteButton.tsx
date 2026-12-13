import { detailMessage } from "../../../i18n/detailMessages";
import { useLanguage } from "../../../i18n/useLanguage";
import { useState } from "react";
// import type { MenuItem } from "./RestaurantMenu";
import type { MenuItem } from "./MenuItem";

type RestaurantMenuDeleteButtonProps = {
    restaurantId: number;
    menu: MenuItem;
    token: string;
    onDeleted: (id: number) => void;
};

export default function RestaurantMenuDeleteButton({
    restaurantId,
    menu,
    token,
    onDeleted
}: RestaurantMenuDeleteButtonProps) {
    const { language, t } = useLanguage();
    const [isDeleting, setIsDeleting] = useState(false);
    const [error, setError] = useState("");

    async function handleDelete() {
        if (isDeleting) return;

        const confirmed = window.confirm(t("confirmDeleteMenu", { name: menu.name }));
        if (!confirmed) return;
        setIsDeleting(true);
        setError("");

        try {
            const response = await fetch(`/api/restaurants/${restaurantId}/menu/${menu.id}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}` },
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message ?? "메뉴를 삭제하지 못했어요.");
            }

            onDeleted(result.id);
        } catch (err) {
            setError(err instanceof Error ? err.message : "메뉴를 삭제하지 못했어요.");
        } finally {
            setIsDeleting(false);
        }
    }

    return (
        <>
            <button type="button" onClick={handleDelete} disabled={isDeleting}>
                {t(isDeleting ? "deleting" : "delete")}
            </button>
            {error && <p role="alert">{detailMessage(error, language)}</p>}
        </>
    );
}


