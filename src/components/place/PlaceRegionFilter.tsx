type PlaceRegionFilterProps = {
    regions: string[];
    value: string;
    onChange: (region: string) => void;
};

export default function PlaceRegionFilter({
    regions,
    value,
    onChange,
}: PlaceRegionFilterProps) {
    return (
        <label>
            지역
            <select
                value={value}
                onChange={(event) => onChange(event.target.value)}
            >
                <option value="">전체</option>
                {regions.map((region) => (
                    <option key={region} value={region}>
                        {region}
                    </option>
                ))}
            </select>
        </label>
    );
}