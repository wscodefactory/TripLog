import "../../style/place/PlaceListSummary.css";

type PlaceListSummaryProps = {
    category: string | null;
    address: string | null;
};

export default function PlaceListSummary({ category, address }: PlaceListSummaryProps) {
    if (!category && !address) return null;
    
    return (
        // <div>
        //     {category && <p>{category}</p>}
        //     {address && <p>{address}</p>}
        // </div>
        <div className="place-list-summary">
            {category && (
                <span className="place-list-summary__category">{category}</span>
            )}
            {address && (
                <p className="place-list-summary__address">{address}</p>
            )}
        </div>
    );
}