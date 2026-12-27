import { detailMessage } from "../../../i18n/detailMessages";
import { useLanguage } from "../../../i18n/useLanguage";
import { useState, type FormEvent } from "react";
// import type { MenuItem } from "./RestaurantMenu";
import type { MenuItem } from "./MenuItem";

type RestaurantMenuFormProps = {
    title?: string;
    restaurantId: number;
    token: string;
    // onCreated: (menu: MenuItem) => void;
    initialMenu: MenuItem | null;
    onSaved: (menu: MenuItem) => void;
};

export default function RestaurantMenuForm({
    title,
    restaurantId,
    token,
    // onCreated
    initialMenu,
    onSaved,
}: RestaurantMenuFormProps) {
    const { language, t } = useLanguage();
    const [isSaving, setIsSaving] = useState(false);
    const [priceOnRequest, setPriceOnRequest] = useState(initialMenu?.price === null);
    const [message, setMessage] = useState<
        string | { key: "menuAdded" | "menuUpdated"; name: string }
    >("");

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (isSaving) return;

        const form = event.currentTarget;
        const formData = new FormData(form);
        const name = String(formData.get("name") ?? "").trim();
        const priceText = String(formData.get("price") ?? "").trim();
        const description = String(formData.get("description") ?? "").trim() || null;

        if (!name) {
            setMessage("메뉴 이름을 입력하세요.");
            return;
        }

        const price = priceOnRequest ? null : Number(priceText);
        if (price !== null && (!priceText || !Number.isInteger(price) || price < 0 || price > 2147483647)) {
            setMessage("가격을 다시 입력해주세요");
            return;
        }

        setIsSaving(true);
        setMessage("");

        // try {
        //     const response = await fetch(`/api/restaurants/${restaurantId}/menu`, {
        //         method: "POST",
        //         headers: {
        //             "Content-Type": "application/json",
        //             Authorization: `Bearer ${token}`,
        //         },
        //         body: JSON.stringify({ name, price, description: description || null }),
        //     });

        //     const result = await response.json();
        //     if(!response.ok) {
        //         throw new Error(result.message ?? "메뉴 등록 실패");
        //     }

        //     onCreated(result);
        //     form.reset();
        //     setMessage(`${result.name} 등록을 완료했어요.`);
        // } catch (error) {
        //     setMessage(error instanceof Error ? error.message : "메뉴 등록에 실패했어요.");
        // } finally {
        //     setIsSaving(false);
        // }

        try {
            const menuUrl = `/api/restaurants/${restaurantId}/menu`;
            const url = initialMenu ? `${menuUrl}/${initialMenu.id}` : menuUrl;

            const response = await fetch(url, {
                method: initialMenu ? "PUT" : "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ name, price, priceOnRequest, description }),
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message ?? "메뉴를 저장하지 못했어요.");
            }

            onSaved(result);

            if (!initialMenu) {
                form.reset();
                setPriceOnRequest(false);
            }

            setMessage({ key: initialMenu ? "menuUpdated" : "menuAdded", name: result.name });
        } catch (error) {
            setMessage(error instanceof Error ? error.message : "메뉴를 저장하지 못했어요.");
        } finally {
            setIsSaving(false);
        }
    }

    return (
        <form className={title ? "place-editor-form" : undefined} onSubmit={handleSubmit}>
            {/* <h4>새 메뉴 등록</h4> */}
            {title ? (
                <h2 className="full-field">{title}</h2>
            ) : (
                <h4>{t(initialMenu ? "editMenuItem" : "newMenuItem")}</h4>
            )}
            <p>
                <label>
                    {/* 메뉴 이름 <input name="name" maxLength={100} required /> */}
                    {t("menuName")}{" "}
                    <input
                        name="name"
                        defaultValue={initialMenu?.name ?? ""}
                        maxLength={100}
                        required
                    />
                </label>
            </p>
            <p>
                <label>
                    {/* 가격(원) <input name="price" type="number" min="0" max="2147483647" step="1" required /> */}
                    {t("menuPrice")}{" "}
                    <input
                        name="price"
                        type="number"
                        defaultValue={initialMenu?.price ?? ""}
                        min="0"
                        max="2147483647"
                        step="1"
                        required={!priceOnRequest}
                        disabled={priceOnRequest}
                    />
                </label>
                <label>
                    <input type="checkbox" checked={priceOnRequest}
                        onChange={event => setPriceOnRequest(event.target.checked)} />
                    {t("menuInquiry")}
                </label>
            </p>
            <p className="full-field">
                <label>
                    {/* 메뉴 설명 <textarea name="description" /> */}
                    {t("menuDescription")}{" "}
                    <textarea name="description" defaultValue={initialMenu?.description ?? ""} />
                </label>
            </p>
            <button type="submit" className={title ? "primary" : undefined} disabled={isSaving}>
                {/* {isSaving ? "등록 중..." : "메뉴 등록"} */}
                {t(isSaving ? "saving" : initialMenu ? "editMenuItem" : "addMenuItem")}
            </button>
            {message && (
                <p role="alert">
                    {typeof message === "string"
                        ? detailMessage(message, language)
                        : t(message.key, { name: message.name })}
                </p>
            )}
        </form>
    );
}
