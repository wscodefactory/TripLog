import {sum} from "./sum";
import { useLanguage } from "../../i18n/useLanguage";

const fields = ["costFood","costTravel","costAdmission","costOther"] as const;



export default function Costs({values, onChange}: {values: number[]; onChange?: (values: number[]) => void}) {
    const {t,language} = useLanguage();
    return <section className="trip-tool" style={{gridColumn:"1 / -1"}}>
        <strong>{t("tripCosts")} · ₩{sum(values).toLocaleString(language)}</strong>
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
