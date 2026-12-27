import {sum} from "./sum";
import { useLanguage } from "../../i18n/useLanguage";

const fields = ["costFood","costTravel","costAdmission","costOther"] as const;



export default function Costs({values, onChange, budget, setBudget}: {budget?: number | null; setBudget?:(v:number|null)=>void; values: number[]; onChange?: (values: number[]) => void}) {
    const {t,language} = useLanguage();
    return <section className="trip-tool" style={{gridColumn:"1 / -1"}}>
        <strong>{t("tripCosts")} · ₩{sum(values).toLocaleString(language)}</strong>
        <div className="trip-row">
            {setBudget ? <label>{t("budgetLabel")} <input type="number" name="budget" inputMode="numeric"
                min={0} max={9999999999} step={1} placeholder="₩" value={budget ?? ""}
                onChange={e=>setBudget(e.target.value==="" ? null : Number(e.target.value))}/></label> :
                budget!=null && <span>{t("budgetLabel")} ₩{budget.toLocaleString(language)}</span>}
            {budget!=null && <>
                <strong role="status">{t(budget < sum(values) ? "overBudget" : "remainingBudget")} · ₩{Math.abs(budget-sum(values)).toLocaleString(language)}</strong>
                {budget>0 && <progress aria-label={t("tripCosts")} value={Math.min(sum(values),budget)} max={budget}/>}
            </>}
        </div>
        <div className="trip-row">
            {fields.map((field,i) => <label key={field}>{t(field)}{" "}
                {onChange ? <input type="number" inputMode="numeric" min={0} max={999999999} step={1}
                    style={{width:136}} placeholder="0" value={values[i] || ""}
                    onChange={e => {
                        const next = [...values];
                        next[i] = Number(e.target.value);
                        onChange(next);
                    }} /> : <b>₩{values[i]?.toLocaleString(language)}</b>}
            </label>)}
        </div>
    </section>;
}
