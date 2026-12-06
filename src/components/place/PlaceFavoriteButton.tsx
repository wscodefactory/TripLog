import { useState } from "react";
import { detailMessageKey } from "../../i18n/detailMessages";
import type { translations } from "../../i18n/translations";
import { useLanguage } from "../../i18n/LanguageProvider";
import { Icon } from "../../features/explore/Icons";

type PlaceFavoriteButtonProps = {
    label?: string;
    showCaption?: boolean;
    // attractionId: number;
    endpoint: string;
    token: string;
    isFavorite: boolean;
    onChanged: () => void;
};

export default function PlaceFavoriteButton({
    label,
    showCaption = false,
    // attractionId,
    endpoint,
    token,
    isFavorite,
    onChanged,
}: PlaceFavoriteButtonProps) {
    const { t } = useLanguage();
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState<keyof typeof translations.ko | null>(null);

    async function handleClick() {
        if (isSaving) return;

        setIsSaving(true);
        setError(null);

        try {
            // const response = await fetch(`/api/places/${attractionId}/favorites`, {
            const response = await fetch(endpoint, {
                method: isFavorite ? "DELETE" : "POST",
                headers: { Authorization: `Bearer ${token}` },
            });

            if (!response.ok) {
                if (!isFavorite && response.status === 409) {
                    setError("favoriteAlreadySaved");
                } else if (!isFavorite && response.status === 404) {
                    setError("favoritePlaceOrAccountMissing");
                } else {
                    const result = await response.json();
                    setError(detailMessageKey(result.message) ?? "favoriteFailed");
                }
                return;
            }

            onChanged();
        } catch {
            setError("favoriteFailed");
        } finally {
            setIsSaving(false);
        }
    }

    return (
        <>
            <button type="button" onClick={handleClick} disabled={isSaving}
                className={label ? "heart-button" : undefined}
                aria-label={label ? t("savePlaceLabel").replace("{place}", () => label) : undefined} aria-pressed={isFavorite}>
                {label ? <Icon name="heart" size={18}/> : t(isSaving ? "working" : isFavorite ? "unsave" : "saveFavorite")}
                {label && showCaption && t(isFavorite ? "placeSaved" : "savePlace")}
            </button>
            {error && <p role="alert">{t(error)}</p>}
        </>
    );
}
