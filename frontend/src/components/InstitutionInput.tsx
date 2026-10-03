import { useState } from "react";
import { UNIVERSITIES } from "../lib/institutions";

type Props = {
    value: string;
    onChange: (value: string) => void;
    university: boolean;
    invalid?: boolean;
    selectClassName?: string;
    inputClassName?: string;
};

export default function InstitutionInput({ value, onChange, university, invalid, selectClassName, inputClassName }: Props) {
    const [otherSelected, setOtherSelected] = useState(false);
    const known = UNIVERSITIES.some((name) => name === value);
    const other = otherSelected || Boolean(value && !known);

    if (!university) return (
        <input className={inputClassName} value={value} maxLength={150} placeholder="Nombre de tu preparatoria"
            onChange={(event) => onChange(event.target.value)} aria-invalid={invalid} />
    );

    return (
        <>
            <select className={selectClassName} value={other ? "OTHER" : value}
                aria-label="Universidad" aria-invalid={invalid}
                onChange={(event) => {
                    setOtherSelected(event.target.value === "OTHER");
                    onChange(event.target.value === "OTHER" ? "" : event.target.value);
                }}>
                <option value="">Selecciona tu universidad</option>
                {UNIVERSITIES.map((name) => <option key={name} value={name}>{name}</option>)}
                <option value="OTHER">Otra…</option>
            </select>
            {other && <input className={inputClassName} value={value} maxLength={150}
                aria-label="Nombre de tu universidad" placeholder="Nombre de tu universidad"
                onChange={(event) => onChange(event.target.value)} aria-invalid={invalid} />}
        </>
    );
}
