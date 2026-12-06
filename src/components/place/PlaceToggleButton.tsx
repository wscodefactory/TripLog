import "../../style/PlaceToggleButton.css";

type PlaceToggleButtonProps = {
    name: string;
    isOpen: boolean;
    onToggle: () => void;
};

export default function PlaceToggleButton({ name, isOpen, onToggle }: PlaceToggleButtonProps) {
    return (
        <button type="button" className="place-toggle-button" onClick={onToggle} aria-expanded={isOpen}>
            {name}
            <span aria-hidden="true">{isOpen ? "▲" : "▼"}</span>
        </button>
    );
}   