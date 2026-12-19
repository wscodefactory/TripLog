import { useLanguage } from "../../i18n/useLanguage";
import DetailSort from "../explore/DetailSort";

type ReviewFilterProps = {
    order: string;
    mineOnly: boolean;
    isLoggedIn: boolean;
    onOrderChange: (order: string) => void;
    onMineOnlyChange: (checked: boolean) => void;
};

export default function ReviewFilters({
    order,
    mineOnly,
    isLoggedIn,
    onOrderChange,
    onMineOnlyChange,
}: ReviewFilterProps) {
    const { t } = useLanguage();
    return (
        <>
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
            <DetailSort label={t("reviewSort")} value={order} onChange={onOrderChange}>
                <option value="latest">{t("reviewLatest")}</option>
                <option value="highest">{t("highestRatingFirst")}</option>
                <option value="lowest">{t("lowestRatingFirst")}</option>
            </DetailSort>
        </>
    );
}
