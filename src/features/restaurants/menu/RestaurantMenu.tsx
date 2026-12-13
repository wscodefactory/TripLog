import { detailMessage } from "../../../i18n/detailMessages";
import { useLanguage } from "../../../i18n/useLanguage";
import { useCatalogText } from "../../../i18n/useCatalogText";
import { useEffect, useState } from "react";
import { useAdminSession } from "../../auth/useAdminSession";
import RestaurantMenuForm from "./RestaurantMenuForm";
// import RestaurantMenuDeleteButton from "./RestaurantMenuDeleteButton";
import RestaurantMenuItem from "./RestaurantMenuItem";
import type { MenuItem } from "./MenuItem";

// export type MenuItem = {
//     id: number;
//     name: string;
//     price: number;
//     description: string | null;
// };

type RestaurantMenuProps = {
    restaurantId: number;
    localize?: boolean;
    revision?: number;
    showCreateForm?: boolean;
};

export default function RestaurantMenu({
    restaurantId,
    localize = false,
    revision = 0,
    showCreateForm = true,
}: RestaurantMenuProps) {
    const { language, t } = useLanguage();
    const [menus, setMenus] = useState<MenuItem[] | null>(null);
    const [error, setError] = useState("");
    const { token, isAdmin } = useAdminSession();
    const [editingId, setEditingId] = useState<number | null>(null);
    // const [sortByPrice, setSortByPrice] = useState(false);
    const [sortOrder, setSortOrder] = useState("default");
    const editingMenu = menus?.find(menu => menu.id === editingId) ?? null;
    const menuText = useCatalogText(
        `/api/restaurants/${restaurantId}/menu`,
        menus ?? [],
        localize ? language : "ko"
    );

    useEffect(() => {
        const controller = new AbortController();

        async function loadMenus() {
            try {
                const response = await fetch(`/api/restaurants/${restaurantId}/menu`, {
                    signal: controller.signal,
                });

                if (!response.ok) {
                    throw new Error(`메뉴를 불러오지 못했어요.`);
                }

                const data: MenuItem[] = await response.json();
                if (!controller.signal.aborted) {
                    setMenus(data);
                    setError("");
                }
            } catch (err) {
                if (controller.signal.aborted) return;
                setError(err instanceof Error ? err.message : "메뉴를 불러오지 못했어요.");
            }
        }

        loadMenus();
        return () => controller.abort();
    }, [restaurantId, revision]);

    if (error) {
        return <p role="alert">{detailMessage(error, language)}</p>;
    }
    if (menus === null) {
        return <p>{t("loadingMenu")}</p>;
    }

    // const visibleMenus = sortByPrice ? [...menus].sort((a, b) => a.price - b.price) : menus;
    let visibleMenus = menus;

    if (sortOrder === "priceAsc") {
        visibleMenus = [...menus].sort((a, b) => a.price - b.price);
    } else if (sortOrder === "priceDesc") {
        visibleMenus = [...menus].sort((a, b) => b.price - a.price);
    }

    // if (menus.length === 0) {
    //     return <p>등록된 메뉴가 없습니다.</p>;
    // }

    return (
        // <ul>
        //     {menus.map((menu) => (
        //         <li key={menu.id}>
        //             <strong>{menu.name}</strong> {menu.price.toLocaleString("ko-KR")}원
        //             {menu.description && <p>{menu.description}</p>}
        //         </li>
        //     ))}
        // </ul>

        <>
            {/* {menus.length > 1 && (
                <label>
                    <input
                        type="checkbox"
                        checked={sortByPrice}
                        onChange={(event) => setSortByPrice(event.target.checked)
                    }
                    />
                    낮은순 정렬
                </label>
            )}  */}
            {menus.length > 1 && (
                <label>
                    {t("menuSort")}
                    <select value={sortOrder} onChange={event => setSortOrder(event.target.value)}>
                        <option value="default">{t("menuDefaultOrder")}</option>
                        <option value="priceAsc">{t("priceAsc")}</option>
                        <option value="priceDesc">{t("priceDesc")}</option>
                    </select>
                </label>
            )}

            {menuText.incomplete && (
                <p role="status">
                    {t("catalogTranslationFallback")}{" "}
                    <button onClick={menuText.retry}>{t("retry")}</button>
                </p>
            )}
            {menus.length === 0 ? (
                <p>{t("emptyMenu")}</p>
            ) : (
                <ul>
                    {/* {menus.map((menu) => ( */}
                    {visibleMenus.map(menu => (
                        // <li key={menu.id}>
                        //     <strong>{menu.name}</strong> {menu.price.toLocaleString("ko-KR")}원
                        //     {menu.description && <p>{menu.description}</p>}
                        //     {isAdmin && (
                        //         <>
                        //             <button type="button" onClick={() => setEditingId(menu.id)}>
                        //                 수정
                        //             </button>

                        //             <RestaurantMenuDeleteButton
                        //                 restaurantId={restaurantId}
                        //                 menu={menu}
                        //                 token={token}
                        //                 onDeleted={(deletedId) => {
                        //                     setMenus((current) =>
                        //                         current?.filter((item) => item.id !== deletedId) ?? null
                        //                     );

                        //                     setEditingId((current) => (
                        //                         current === deletedId ? null : current
                        //                     ));
                        //                 }}
                        //             />
                        //         </>
                        //     )}
                        // </li>
                        <RestaurantMenuItem
                            key={menu.id}
                            restaurantId={restaurantId}
                            menu={menuText.display(menu)}
                            isAdmin={isAdmin}
                            token={token}
                            onEdit={setEditingId}
                            onDeleted={deletedId => {
                                setMenus(
                                    current =>
                                        current?.filter(item => item.id !== deletedId) ?? null
                                );
                                setEditingId(current => (current === deletedId ? null : current));
                            }}
                        />
                    ))}
                </ul>
            )}

            {isAdmin && (editingMenu || showCreateForm) && (
                <>
                    {editingMenu && (
                        <button type="button" onClick={() => setEditingId(null)}>
                            {t(showCreateForm ? "backToNewMenu" : "cancel")}
                        </button>
                    )}
                    <RestaurantMenuForm
                        key={editingMenu?.id ?? "new"}
                        restaurantId={restaurantId}
                        token={token}
                        initialMenu={editingMenu}
                        // onCreated={(savedMenu) => {
                        //     setMenus((current) => [...(current ?? []), savedMenu]);
                        onSaved={savedMenu => {
                            setMenus(current => {
                                const list = current ?? [];

                                if (list.some(menu => menu.id === savedMenu.id)) {
                                    return list.map(menu =>
                                        menu.id === savedMenu.id ? savedMenu : menu
                                    );
                                }

                                return [...list, savedMenu];
                            });
                        }}
                    />
                </>
            )}
        </>
    );
}
