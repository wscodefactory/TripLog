import { useState } from "react";
// import type { Restaurant } from "./RestaurantList";
import type { Restaurant } from "./Restaurant";

type RestaurantDeleteButtonProps = {
    restaurant: Restaurant;
    token: string;
    onDeleted: (id: number) => void;
};

export default function RestaurantDeleteButton({
    restaurant,
    token,
    onDeleted,
}: RestaurantDeleteButtonProps) {
    const [isDeleting, setIsDeleting] = useState(false);
    const [error, setError] = useState("");

    async function handleDelete() {
        if (isDeleting) return;

        const confirmed = window.confirm(
            `‘${restaurant.name}’ 맛집을 휴지통으로 옮길까요?\n메뉴와 사진은 복구할 때까지 보관돼요.`,
        );
        if (!confirmed) return;

        setIsDeleting(true);
        setError("");

        try {
            const response = await fetch(`/api/restaurants/${restaurant.id}`, {
                method: "DELETE",
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            const result = await response.json();
            if (!response.ok) {
                throw new Error(result.message ?? "맛집을 삭제하지 못했어요.");
            }

            if (result.warning) window.alert(result.warning);
            onDeleted(result.id);
        } catch (err) {
            setError(err instanceof Error ? err.message : "맛집을 삭제하지 못했어요.");
        } finally {
            setIsDeleting(false);
        }
    }

    return (
        <>
            <button type="button" onClick={handleDelete} disabled={isDeleting}>
                {isDeleting ? "삭제 중…" : "휴지통으로 이동"}
            </button>
            {error && <p role="alert">{error}</p>}
        </>
    );
}
