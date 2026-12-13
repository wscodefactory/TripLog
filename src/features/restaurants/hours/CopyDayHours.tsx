import { useId, useRef, useState } from "react";
import { weekdays, type Weekday } from "../Restaurant";

type Props = {
    source: Weekday;
    inputHint: string;
    onApply: (targets: Weekday[]) => void;
};

export default function CopyDayHours({ source, inputHint, onApply }: Props) {
    const [open, setOpen] = useState(false);
    const [targets, setTargets] = useState<Weekday[]>([]);
    const [message, setMessage] = useState("");
    const panelId = useId();
    const toggle = useRef<HTMLButtonElement>(null);
    const availableDays = weekdays.filter(day => day.key !== source);
    const availableKeys = availableDays.map(day => day.key);
    const presets = [
        { label: "평일", days: availableKeys.filter(key => key !== "sat" && key !== "sun") },
        { label: "주말", days: availableKeys.filter(key => key === "sat" || key === "sun") },
        { label: "전체", days: availableKeys },
    ];

    function apply() {
        onApply(targets);
        const names = weekdays.filter(day => targets.includes(day.key)).map(day => day.label);
        setMessage(`${names.join(", ")}에 적용했어요.`);
        setTargets([]);
        setOpen(false);
        toggle.current?.focus({ preventScroll: true });
    }

    return (
        <div className="hours-copy">
            <button type="button" className="hours-copy-toggle" ref={toggle}
                aria-expanded={open} aria-controls={panelId}
                onClick={() => {
                    setOpen(!open);
                    setTargets([]);
                    setMessage("");
                }}>
                다른 요일에 적용
            </button>
            <fieldset id={panelId} className="hours-copy-panel" hidden={!open}>
                <legend>적용할 요일</legend>
                <p>선택한 요일은 영업일로 바뀌고, 시간은 이 요일의 입력값으로 교체돼요.</p>
                <div className="hours-copy-presets" role="group" aria-label="요일 빠른 선택">
                    {presets.map(({ label, days }) => (
                        <button key={label} type="button"
                            aria-pressed={targets.length === days.length && days.every(key => targets.includes(key))}
                            onClick={() => setTargets(days)}>
                            {label}
                        </button>
                    ))}
                </div>
                <div className="hours-copy-days">
                    {availableDays.map(({ key, label }) => (
                        <label key={key}>
                            <input type="checkbox" value={key} checked={targets.includes(key)}
                                onChange={event => {
                                    const checked = event.currentTarget.checked;
                                    setTargets(previous => checked
                                        ? [...previous, key] : previous.filter(day => day !== key));
                                }} />
                            {label}
                        </label>
                    ))}
                </div>
                {inputHint && <p>{inputHint}</p>}
                <button type="button" className="primary" disabled={!targets.length || !!inputHint}
                    onClick={apply}>
                    {targets.length ? `선택한 ${targets.length}개 요일에 적용` : "요일을 선택해 주세요"}
                </button>
            </fieldset>
            <span className="hours-copy-feedback" role="status">{message}</span>
        </div>
    );
}
