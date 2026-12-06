type PlaceRegionInputProps = {
    defaultValue: string;
};

export default function PlaceRegionInput({ defaultValue }: PlaceRegionInputProps) {
    return (
        <p>
            <label>
                지역
                <input
                    name="region"
                    type="text"
                    maxLength={50}
                    placeholder="예: 서울, 부산, 제주"
                    defaultValue={defaultValue}
                />
            </label>
        </p>
    );
}