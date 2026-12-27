import { useState, useSyncExternalStore } from "react";
import CopyDayHours from "./CopyDayHours";
import ClosureRuleFields from "./ClosureRuleFields";
import { is24HourDay, weekdays, type BusinessHours, type DayHours, type Weekday } from "../Restaurant";

type Props = {
    hours: BusinessHours | null;
    disabled: boolean;
};

function draftFromDay(day: DayHours | undefined) {
    const times = day?.closed === false ? day : undefined;
    return {
        status: is24HourDay(day) ? "allDay" : day ? (day.closed ? "closed" : "open") : "unregistered",
        open: times?.open ?? "",
        close: is24HourDay(day) ? "" : (times?.close ?? ""),
        break_start: times?.break_start ?? "",
        break_end: times?.break_end ?? "",
        last_order: times?.last_order ?? "",
    };
}

type DayDraft = ReturnType<typeof draftFromDay>;

function hoursRangeError(draft: DayDraft) {
    return draft.open && draft.open === draft.close
        ? "영업 시작 시간과 종료 시간을 다르게 입력해 주세요."
        : "";
}

function copyHint(draft: DayDraft) {
    if (draft.status === "open") {
        if (!draft.open || !draft.close) return "영업 시작·종료 시간을 먼저 입력해 주세요.";
        const rangeError = hoursRangeError(draft);
        if (rangeError) return rangeError;
    }
    if (Boolean(draft.break_start) !== Boolean(draft.break_end)) {
        return "브레이크타임의 시작과 종료를 함께 입력해 주세요.";
    }
    return "";
}

type DayHoursRowProps = {
    weekday: Weekday;
    label: string;
    draft: DayDraft;
    onChange: (draft: DayDraft) => void;
    onCopy: (targets: Weekday[]) => void;
    compact: boolean;
};

const mobileLayout = window.matchMedia("(max-width: 600px)");
function subscribeToLayout(onChange: () => void) {
    mobileLayout.addEventListener("change", onChange);
    return () => mobileLayout.removeEventListener("change", onChange);
}

function DayHoursRow({ weekday, label, draft, compact, onChange, onCopy }: DayHoursRowProps) {
    const { status, open: start, close: end } = draft;
    const allDay = status === "allDay";
    const isOpen = status === "open" || allDay;
    let summary = status === "closed" ? "정기휴무" : "미등록";
    if (allDay) {
        summary = "24시간 영업";
    } else if (isOpen) {
        const close = start && end && end < start ? `익일 ${end}` : end;
        summary = start || end ? `${start || "…"}–${close || "…"}` : "시간 미입력";
    }

    return (
        <details
            className="hours-editor-day"
            open={compact ? undefined : true}
            onInvalidCapture={(event) => {
                event.currentTarget.open = true;
            }}
        >
            <summary hidden={!compact}>
                <strong>{label}</strong>
                <span>{summary}</span>
            </summary>
            <label>
                {compact ? `${label} 운영 상태` : label}
                <select
                    name={`hours_${weekday}_status`}
                    value={status}
                    onChange={(event) => onChange({ ...draft, status: event.currentTarget.value })}
                >
                    <option value="unregistered">미등록</option>
                    <option value="open">영업</option>
                    <option value="allDay">24시간 영업</option>
                    <option value="closed">정기휴무</option>
                </select>
            </label>

            <fieldset hidden={!isOpen} disabled={!isOpen}>
                <legend>{label} 영업시간</legend>

                <label hidden={allDay}>
                    시작 시간
                    <input
                        type="time"
                        name={`hours_${weekday}_open`}
                        value={start}
                        onChange={(event) => onChange({ ...draft, open: event.currentTarget.value })}
                        disabled={allDay}
                        required={!allDay}
                    />
                </label>

                <label hidden={allDay}>
                    종료 시간
                    <input
                        type="time"
                        name={`hours_${weekday}_close`}
                        value={end}
                        ref={(input) => {
                            input?.setCustomValidity(hoursRangeError(draft));
                        }}
                        onChange={(event) => onChange({ ...draft, close: event.currentTarget.value })}
                        disabled={allDay}
                        required={!allDay}
                    />
                </label>
                <label>
                    브레이크타임 시작 (선택)
                    <input
                        type="time"
                        name={`hours_${weekday}_break_start`}
                        value={draft.break_start}
                        onChange={(event) =>
                            onChange({ ...draft, break_start: event.currentTarget.value })
                        }
                    />
                </label>

                <label>
                    브레이크타임 종료 (선택)
                    <input
                        type="time"
                        name={`hours_${weekday}_break_end`}
                        value={draft.break_end}
                        onChange={(event) =>
                            onChange({ ...draft, break_end: event.currentTarget.value })
                        }
                    />
                </label>

                <label>
                    라스트오더 (선택)
                    <input
                        type="time"
                        name={`hours_${weekday}_last_order`}
                        value={draft.last_order}
                        onChange={(event) =>
                            onChange({ ...draft, last_order: event.currentTarget.value })
                        }
                    />
                </label>
            </fieldset>
            {isOpen && <CopyDayHours source={weekday} onApply={onCopy} inputHint={copyHint(draft)} />}
        </details>
    );
}

export default function RestaurantHoursFields({ hours, disabled }: Props) {
    const compact = useSyncExternalStore(subscribeToLayout, () => mobileLayout.matches);
    const [edits, setEdits] = useState<Partial<Record<Weekday, DayDraft>>>({});

    function copyDay(source: Weekday, targets: Weekday[]) {
        setEdits((previous) => {
            const draft = previous[source] ?? draftFromDay(hours?.[source]);
            const next = { ...previous };
            for (const target of targets) next[target] = { ...draft };
            return next;
        });
    }
    return (
        <fieldset
            className={compact ? "full-field hours-editor-mobile" : "full-field"}
            disabled={disabled}
        >
            <legend>요일별 영업시간</legend>

            {/* {weekdays.map(({ key, label }) => (
                <label key={key}>
                    {label}
                    <select
                        name={`hours_${key}_status`}
                        defaultValue={getDayStatus(hours?.[key])}
                    >
                        <option value="unregistered">미등록</option>
                        <option value="open">영업</option>
                        <option value="closed">정기휴무</option>
                    </select>
                </label>
            ))} */}
            {weekdays.map(({ key, label }) => (
                <DayHoursRow
                    key={key}
                    weekday={key}
                    label={label}
                    draft={edits[key] ?? draftFromDay(hours?.[key])}
                    compact={compact}
                    onChange={(draft) => setEdits((previous) => ({ ...previous, [key]: draft }))}
                    onCopy={(targets) => copyDay(key, targets)}
                />
            ))}
            <ClosureRuleFields rules={hours?.closures} />
            <label className="full-field">
                임시휴무일 (선택, 쉼표로 구분)
                <input
                    name="hours_closed_dates"
                    placeholder="YYYY-MM-DD, YYYY-MM-DD"
                    defaultValue={hours?.closed_dates?.join(", ")}
                />
            </label>
        </fieldset>
    );
}
