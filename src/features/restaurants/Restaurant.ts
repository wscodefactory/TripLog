export type Weekday = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";

export const weekdays: { key: Weekday; label: string }[] = [
    { key: "mon", label: "월요일" },
    { key: "tue", label: "화요일" },
    { key: "wed", label: "수요일" },
    { key: "thu", label: "목요일" },
    { key: "fri", label: "금요일" },
    { key: "sat", label: "토요일" },
    { key: "sun", label: "일요일" },
];


export type DayHours =
    | { closed: true }
    | {
        closed: false;
        open: string;
        close: string;
        break_start?: string;
        break_end?: string;
        last_order?: string;
    };

export type ClosureRule = {
    weekday: Weekday;
    except_dates?: string[];
} & (
    | { type: "monthly"; weeks: number[]; shift_holiday?: boolean }
    | { type: "biweekly"; anchor: string }
    | { type: "market"; open_days: number[] }
);

export type BusinessHours = Partial<Record<Weekday, DayHours>> & {
    closures?: ClosureRule[];
    closed_dates?: string[];
};

export function is24HourDay(day?: DayHours) {
    return day?.closed === false && day.open === "00:00" && day.close === "24:00";
}

export type Restaurant = {
    id: number;
    name: string;
    address: string | null;
    latitude: number | null;
    longitude: number | null;
    region: string | null;
    food_category: string | null;
    description: string | null;
    phone: string | null;
    business_hours: BusinessHours | null;
    image_url: string | null;
    image_urls: string[];
};
