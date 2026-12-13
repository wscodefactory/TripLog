type SearchablePlace = {
    name: string;
    address: string | null;
};

export function matchesPlaceSearch(place: SearchablePlace, words: string[]) {
    const name = place.name.toLowerCase();
    const address = (place.address ?? "").toLowerCase();

    return words.every((word) => name.includes(word) || address.includes(word));
}