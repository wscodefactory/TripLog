import { regionOptions, shortRegionName } from "../../../shared/regions.js";

type PlaceRegionInputProps = {
    defaultValue: string;
};

export default function PlaceRegionInput({ defaultValue }: PlaceRegionInputProps) {
    const region = shortRegionName(defaultValue.trim());
    return (
        <label>
            지역
            <select name="region" defaultValue={region}>
                <option value="">지역 선택 안 함</option>
                {region && !regionOptions.includes(region) && (
                    <option value={region}>{region} (기존 값)</option>
                )}
                {regionOptions.map(option => (
                    <option key={option} value={option}>{option}</option>
                ))}
            </select>
        </label>
    );
}
