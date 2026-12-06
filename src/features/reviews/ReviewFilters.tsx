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
    return (
        <>
            <label>
                <input
                    type="checkbox"
                    checked={highestFirst}
                    onChange={(event) => onHighestFirstChange(event.target.checked)}
                />
                별점 높은 순으로 보기
            </label>

            {isLoggedIn && (
                <label>
                    <input
                        type="checkbox"
                        checked={mineOnly}
                        onChange={(event) => onMineOnlyChange(event.target.checked)}
                    />
                    내 리뷰만 보기
                </label>
            )}
        </>
    );  
}