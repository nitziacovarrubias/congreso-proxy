import { useState } from "react";
import { HIGH_SCHOOLS, UNIVERSITIES } from "../lib/institutions";
import "./InstitutionInput.css";

type Props = {
    value: string;
    onChange: (value: string) => void;
    university: boolean;
    invalid?: boolean;
    selectClassName?: string;
    inputClassName?: string;
};

export default function InstitutionInput({ value, onChange, university, invalid, selectClassName, inputClassName }: Props) {
    const kind = university ? "university" : "high-school";
    const [otherSelected, setOtherSelected] = useState<typeof kind | null>(null);
    const institutions: readonly string[] = university ? UNIVERSITIES : HIGH_SCHOOLS;
    const known = institutions.includes(value);
    const other = otherSelected === kind || Boolean(value && !known);
    const label = university ? "Universidad" : "Preparatoria";
    const placeholder = university ? "Nombre de tu universidad" : "Nombre de tu preparatoria";

    return (
        <>
            <select className={selectClassName} value={other ? "OTHER" : value}
                aria-label={label} aria-invalid={invalid}
                onChange={(event) => {
                    setOtherSelected(event.target.value === "OTHER" ? kind : null);
                    onChange(event.target.value === "OTHER" ? "" : event.target.value);
                }}>
                <option value="">{university ? "Selecciona tu universidad" : "Selecciona tu preparatoria"}</option>
                {institutions.map((name) => <option key={name} value={name}>{name}</option>)}
                <option value="OTHER">Otra…</option>
            </select>
            {other && <input className={inputClassName} value={value} maxLength={150}
                aria-label={placeholder} placeholder={placeholder}
                onChange={(event) => onChange(event.target.value)} aria-invalid={invalid} />}
        </>
    );
}
