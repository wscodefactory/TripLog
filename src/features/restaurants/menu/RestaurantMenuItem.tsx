import { useLanguage } from "../../../i18n/useLanguage";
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
    const { language, t } = useLanguage();
    return (
        <li>
            <div className="menu-item-heading">
                <strong>{menu.name}</strong>
                <span>
                    {language === "ko"
                        ? menu.price.toLocaleString("ko") + "원"
                        : menu.price.toLocaleString(language, {
                              style: "currency",
                              currency: "KRW",
                          })}
                </span>
            </div>
            {menu.description && <p>{menu.description}</p>}

            {isAdmin && (
                <>
                    <button type="button" onClick={() => onEdit(menu.id)}>
                        {t("edit")}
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
