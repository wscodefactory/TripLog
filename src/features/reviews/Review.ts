export type Review = {
    id: number;
    attraction_id: number;
    rating: number;
    content: string;
    is_mine: boolean;
    created_at: string;
    updated_at: string | null;
};