import type { MenuItem } from "./MenuItem";
import RestaurantMenuDeleteButton from "./RestaurantMenuDeleteButton";

type RestaurantMenuItemProps = {
    restaurantId: number;
    menu: MenuItem;
    isAdmin: boolean;
    token: string;
    onEdit: (id: number) => void;
    onDeleted: (id: number) => void;
};

export default function RestaurantMenuItem({
    restaurantId,
    menu,
    isAdmin,
    token,
    onEdit,
    onDeleted,
}: RestaurantMenuItemProps) {
    return (
        <li>
            <strong>{menu.name}</strong> {menu.price.toLocaleString("ko-KR")}원
            {menu.description && <p>{menu.description}</p>}

            {isAdmin && (
                <>
                    <button type="button" onClick={() => onEdit(menu.id)}>
                        수정
                    </button>
                    <RestaurantMenuDeleteButton
                        restaurantId={restaurantId}
                        menu={menu}
                        token={token}
                        onDeleted={onDeleted}
                    />
                </>
            )}
        </li>
    );
}