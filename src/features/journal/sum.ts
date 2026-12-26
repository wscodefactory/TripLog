export function sum(costs: number[] = []) {
    return costs.reduce((total, n) => total + n, 0);
}
