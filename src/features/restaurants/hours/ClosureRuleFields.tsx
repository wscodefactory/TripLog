import { useState } from "react";
import { weekdays, type ClosureRule, type Weekday } from "../Restaurant";

function newRule(type: ClosureRule["type"], weekday: Weekday): ClosureRule {
    if (type === "biweekly") return { type, weekday, anchor: "" };
    if (type === "market") return { type, weekday, open_days: [] };
    return { type, weekday, weeks: [1] };
}

export default function ClosureRuleFields({ rules = [] }: { rules?: ClosureRule[] }) {
    const [rows, setRows] = useState(() => rules.map((rule, id) => ({ id, rule })));
    const [nextId, setNextId] = useState(rules.length);
    function update(id: number, rule: ClosureRule) {
        setRows(current => current.map(row => (row.id === id ? { id, rule } : row)));
    }
    return (
        <fieldset className="closure-editor">
            <legend>반복 휴무</legend>
            <input
                type="hidden"
                name="hours_closures"
                value={JSON.stringify(rows.map(row => row.rule))}
            />
            {rows.map(({ id, rule }, index) => (
                <fieldset key={id} className="closure-rule">
                    <legend>휴무 규칙 {index + 1}</legend>
                    <label>
                        반복 방식
                        <select
                            value={rule.type}
                            onChange={e =>
                                update(id, {
                                    ...newRule(e.target.value as ClosureRule["type"], rule.weekday),
                                    ...(rule.except_dates && { except_dates: rule.except_dates }),
                                })
                            }
                        >
                            <option value="monthly">매월 특정 주차</option>
                            <option value="biweekly">격주</option>
                            <option value="market">장날에만 영업</option>
                        </select>
                    </label>
                    <label>
                        적용 요일
                        <select
                            value={rule.weekday}
                            onChange={e => update(id, { ...rule, weekday: e.target.value as Weekday })}
                        >
                            {weekdays.map(day => (
                                <option key={day.key} value={day.key}>
                                    {day.label}
                                </option>
                            ))}
                        </select>
                    </label>
                    {rule.type === "monthly" && (
                        <>
                            <fieldset className="closure-weeks">
                                <legend>쉬는 주차</legend>
                                {[1, 2, 3, 4, 5, -1].map(n => (
                                    <label key={n}>
                                        <input
                                            type="checkbox"
                                            checked={rule.weeks.includes(n)}
                                            onChange={e =>
                                                update(id, {
                                                    ...rule,
                                                    weeks: e.target.checked
                                                        ? [...rule.weeks, n]
                                                        : rule.weeks.filter(value => value !== n),
                                                })
                                            }
                                        />
                                        {n === -1 ? "마지막" : `${n}번째`}
                                    </label>
                                ))}
                            </fieldset>
                            <label className="closure-check">
                                <input
                                    type="checkbox"
                                    checked={!!rule.shift_holiday}
                                    onChange={e =>
                                        update(id, { ...rule, shift_holiday: e.target.checked })
                                    }
                                />
                                공휴일과 겹치면 다음 평일에 휴무
                            </label>
                        </>
                    )}
                    {rule.type === "biweekly" && (
                        <label>
                            실제로 쉬는 기준 날짜
                            <input
                                type="date"
                                name={`closure_anchor_${index}`}
                                required
                                defaultValue={rule.anchor}
                            />
                        </label>
                    )}
                    {rule.type === "market" && (
                        <label>
                            매월 장이 서는 날짜 (쉼표로 구분)
                            <input
                                required
                                placeholder="2, 7, 12, 17, 22, 27"
                                defaultValue={rule.open_days.join(", ")}
                                onChange={e =>
                                    update(id, {
                                        ...rule,
                                        open_days: e.target.value
                                            .split(",")
                                            .map(value => Number(value.trim())),
                                    })
                                }
                            />
                        </label>
                    )}
                    <label>
                        휴무에서 제외할 날짜 (선택, 쉼표로 구분)
                        <input
                            placeholder="YYYY-MM-DD"
                            defaultValue={rule.except_dates?.join(", ")}
                            onChange={e => {
                                const dates = e.target.value
                                    .split(",")
                                    .map(value => value.trim())
                                    .filter(Boolean);
                                const next = { ...rule };
                                if (dates.length) next.except_dates = dates;
                                else delete next.except_dates;
                                update(id, next);
                            }}
                        />
                    </label>
                    <button
                        type="button"
                        onClick={() => setRows(current => current.filter(row => row.id !== id))}
                    >
                        규칙 삭제
                    </button>
                </fieldset>
            ))}
            <button
                type="button"
                onClick={() => {
                    setRows(current => [...current, { id: nextId, rule: newRule("monthly", "mon") }]);
                    setNextId(nextId + 1);
                }}
            >
                휴무 규칙 추가
            </button>
        </fieldset>
    );
}
