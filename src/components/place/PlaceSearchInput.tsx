// type PlaceSearchInputProps = {
//     label: string;
//     placeholder : string;
//     value: string;
//     onChange: (value: string) => void;
// };

// export default function PlaceSearchInput({
//     label,
//     placeholder,
//     value,
//     onChange
// }: PlaceSearchInputProps) {
//     return(
//         <label>
//             {label}
//             <input
//                 type="search"
//                 placeholder={placeholder}
//                 value={value}
//                 onChange={(event) => onChange(event.target.value)}
//             />
//         </label>
//     );
// }

import { useRef } from "react";

type PlaceSearchInputProps = {
    label: string;
    showClearButton?: boolean;
    placeholder: string;
    value: string;
    onChange: (value: string) => void;
};

export default function PlaceSearchInput({
    label,
    showClearButton = false,
    placeholder,
    value,
    onChange,
}: PlaceSearchInputProps) {
    const inputRef = useRef<HTMLInputElement>(null);

    function handleClear() {
        onChange("");
        inputRef.current?.focus();
    }

    return (
        <>
            <label>
                {label}
                <input
                    ref={inputRef}
                    type="search"
                    placeholder={placeholder}
                    value={value}
                    onChange={(event) => onChange(event.target.value)}
                />
            </label>

            {showClearButton && value.length > 0 && (
                <button type="button" onClick={handleClear}>
                    검색어 지우기
                </button>
            )}
        </>
    );
}
