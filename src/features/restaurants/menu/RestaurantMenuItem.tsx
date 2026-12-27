import { useLanguage } from "../../../i18n/useLanguage";
import { placePhoto } from "../../../utils/place/placePhoto";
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
    const photo = placePhoto(menu.image_url?.trim() || null);
    return (
        <li className="menu-card">
            <div className="menu-card-info">
                <h3>{menu.name}</h3>
                {menu.description && <p>{menu.description}</p>}
                <strong>
                    {menu.price === null ? t("menuInquiry") : language === "ko"
                        ? <>{menu.price.toLocaleString("ko")}<small>원</small></>
                        : menu.price.toLocaleString(language, {
                              style: "currency",
                              currency: "KRW",
                          })}
                </strong>
            </div>
            {photo && (
                <img
                    key={photo}
                    src={photo}
                    alt=""
                    loading="lazy"
                    onError={event => { event.currentTarget.hidden = true; }}
                />
            )}

            {isAdmin && (
                <div className="menu-card-actions">
                    <button type="button" onClick={() => onEdit(menu.id)}>
                        {t("edit")}
                    </button>
                    <RestaurantMenuDeleteButton
                        restaurantId={restaurantId}
                        menu={menu}
                        token={token}
                        onDeleted={onDeleted}
                    />
                </div>
            )}
        </li>
    );
}
