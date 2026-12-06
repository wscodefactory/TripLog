type FavoritesOnlyCheckboxProps = {
    checked: boolean;
    onChange: (checked: boolean) => void;
};

export default function FavoritesOnlyCheckbox({
    checked,
    onChange,
}: FavoritesOnlyCheckboxProps) {
    return (
        <label>
            <input
                type="checkbox"
                checked={checked}
                onChange={(event) => onChange(event.target.checked)}
            />
            즐겨찾기만 보기
        </label>
    );
}