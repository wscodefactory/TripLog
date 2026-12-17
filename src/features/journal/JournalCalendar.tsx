import { useState } from "react";
import { Icon } from "../../components/ui/Icons";
import { useLanguage } from "../../i18n/useLanguage";

type CalendarProps = {
    dates: Set<string>;
    selected: string;
    busy: boolean;
    onFilter: (date: string) => void;
    onWrite: (date: string) => void;
};

export default function JournalCalendar({ dates, selected, busy, onFilter, onWrite }: CalendarProps) {
    const { language, t } = useLanguage();
    const [today] = useState(() => new Date());
    const [month, setMonth] = useState(() => {
        const date = selected ? new Date(selected + "T00:00:00") : today;
        return new Date(date.getFullYear(), date.getMonth(), 1);
    });
    const year = month.getFullYear();
    const index = month.getMonth();
    const days = new Date(year, index + 1, 0).getDate();
    const weekdays = new Intl.DateTimeFormat(language, { weekday: "short" });
    const fullDate = new Intl.DateTimeFormat(language, { dateStyle: "long" });

    return (
        <aside className="journal-calendar" aria-label={t("travelCalendar")}>
            <header>
                <h2 aria-live="polite">{month.toLocaleDateString(language, { year: "numeric", month: "long" })}</h2>
                <button onClick={() => setMonth(new Date(year, index - 1, 1))} aria-label={t("previousMonth")}>
                    <Icon name="back" size={16} />
                </button>
                <button onClick={() => setMonth(new Date(year, index + 1, 1))} aria-label={t("nextMonth")}>
                    <Icon name="arrow" size={16} />
                </button>
            </header>
            <div className="month-days" key={month.getTime()}>
                {Array.from({ length: 7 }, (_, day) => (
                    <small key={day}>{weekdays.format(new Date(2023, 0, day + 1))}</small>
                ))}
                {Array.from({ length: days }, (_, i) => {
                    const date = new Date(year, index, i + 1);
                    const key = date.toLocaleDateString("sv-SE");
                    const recorded = dates.has(key);
                    const label = t(recorded ? "filterDay" : "writeDay", { date: fullDate.format(date) });
                    return (
                        <button key={key} style={i === 0 ? { gridColumnStart: month.getDay() + 1 } : undefined}
                            data-recorded={recorded} disabled={busy} aria-label={label} title={label}
                            aria-current={date.toDateString() === today.toDateString() ? "date" : undefined}
                            aria-pressed={recorded ? selected === key : undefined}
                            onClick={() => recorded ? onFilter(selected === key ? "" : key) : onWrite(key)}>
                            {i + 1}
                        </button>
                    );
                })}
            </div>
            <footer>
                <span>{t("recordedDay")}</span>
                <button onClick={() => {
                    setMonth(new Date(today.getFullYear(), today.getMonth(), 1));
                    onFilter("");
                }}>{t("todayLabel")}</button>
            </footer>
        </aside>
    );
}
