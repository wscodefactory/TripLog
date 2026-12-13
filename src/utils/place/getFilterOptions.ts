export function getFilterOptions(values: (string | null)[]) {
    const options = new Set<string>();
    for (const value of values) {
        if (value) options.add(value);
    }
    return [...options].sort((a, b) => a.localeCompare(b, "ko"));
}
