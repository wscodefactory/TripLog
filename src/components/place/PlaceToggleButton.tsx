import { Icon } from "../ui/Icons";
import "../../style/place/PlaceToggleButton.css";

type PlaceToggleButtonProps = {
    name: string;
    isOpen: boolean;
    onToggle: () => void;
};

export default function PlaceToggleButton({ name, isOpen, onToggle }: PlaceToggleButtonProps) {
    return (
        <button type="button" className="place-toggle-button" onClick={onToggle} aria-expanded={isOpen}>
            <span>{name}</span>
            <Icon name="chevron" size={15} />
        </button>
    );
}   