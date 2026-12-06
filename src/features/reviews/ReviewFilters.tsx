import { useLanguage } from "../../i18n/LanguageProvider";
type ReviewFilterProps = {
    highestFirst: boolean;
    mineOnly: boolean;
    isLoggedIn: boolean;
    onHighestFirstChange: (checked: boolean) => void;
    onMineOnlyChange: (checked: boolean) => void;
};

export default function ReviewFilters({
    highestFirst,
    mineOnly,
    isLoggedIn,
    onHighestFirstChange,
    onMineOnlyChange,
}: ReviewFilterProps) {
    const { t } = useLanguage();
    return (
        <>
            <label>
                <input
                    type="checkbox"
                    checked={highestFirst}
                    onChange={(event) => onHighestFirstChange(event.target.checked)}
                />
                {t("highestRatingFirst")}
            </label>

            {isLoggedIn && (
                <label>
                    <input
                        type="checkbox"
                        checked={mineOnly}
                        onChange={(event) => onMineOnlyChange(event.target.checked)}
                    />
                    {t("onlyMyReviews")}
                </label>
            )}
        </>
    );  
}
