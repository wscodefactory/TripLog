export const scores = [1, 2, 3, 4, 5] as const;

// export type Review = {
//     id: number;
//     attraction_id: number;
//     rating: number;
//     content: string;
//     is_mine: boolean;
//     created_at: string;
//     updated_at: string | null;
// };

type ReviewFields = {
    id: number;
    rating: number;
    content: string;
    is_mine: boolean;
    created_at: string;
    updated_at: string | null;
    author_nickname: string | null;
};

export type Review = ReviewFields & (
    | { attraction_id: number}
    | { restaurant_id: number}
);