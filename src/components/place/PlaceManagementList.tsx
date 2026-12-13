import type { ReactNode } from "react";

type Props = {
    title: string;
    favoriteStatus: string;
    children: ReactNode;
};

export default function PlaceManagementList({ title, favoriteStatus, children }: Props) {
    return (
        <section className="management-card management-list">
            <header className="management-card-heading">
                <h2>{title}</h2>
                {favoriteStatus && <p role="status">{favoriteStatus}</p>}
            </header>
            {children}
        </section>
    );
}
