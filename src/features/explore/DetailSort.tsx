import type { ReactNode } from "react";
import { Icon } from "../../components/ui/Icons";

type Props = {
    label: string;
    value: string;
    onChange: (value: string) => void;
    children: ReactNode;
};

export default function DetailSort({ label, value, onChange, children }: Props) {
    return (
        <div className="detail-sort">
            <Icon name="swap" size={15} />
            <select aria-label={label} value={value} onChange={event => onChange(event.target.value)}>
                {children}
            </select>
            <Icon name="chevron" size={15} />
        </div>
    );
}
