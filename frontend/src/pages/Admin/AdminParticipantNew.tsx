import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import {
    HiCheck,
    HiOutlineAcademicCap,
    HiOutlineCash,
    HiOutlineDocumentText,
    HiOutlineIdentification,
    HiOutlineMail,
    HiOutlinePhone,
    HiOutlineReceiptTax,
    HiOutlineUser,
} from "react-icons/hi";
import { api, ApiError } from "../../lib/apiClient";
import { AVAILABLE_SEMESTERS, CAREERS } from "../../lib/careers";
import { COUNTRY_CODES, countryByIso, nationalDigits } from "../../lib/countryCodes";
import type { AcademicLevel } from "../../lib/types";
import "./AdminParticipantNew.css";

export default function AdminParticipantNew() {
    const navigate = useNavigate();
    const packages = useQuery({ queryKey: ["public-packages"], queryFn: api.public.packages });
    const [form, setForm] = useState({
        packageId: "",
        firstName: "",
        lastName: "",
        secondLastName: "",
        email: "",
        countryIso: "MX",
        phone: "",
        isStudent: true,
        academicLevel: "UNIVERSITY" as AcademicLevel,
        isITHStudent: true,
        controlNumber: "",
        institutionName: "",
        career: CAREERS[0].value as string,
        semester: String(AVAILABLE_SEMESTERS[0]),
        notes: "",
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [possibleDuplicate, setPossibleDuplicate] = useState(false);

    useEffect(() => {
        if (!form.packageId && packages.data?.[0]) {
            setForm((current) => ({ ...current, packageId: packages.data![0]!.id }));
        }
    }, [packages.data, form.packageId]);

    const selectedPackage = useMemo(
        () => packages.data?.find((item) => item.id === form.packageId) ?? null,
        [packages.data, form.packageId],
    );
    const selectedCountry = countryByIso(form.countryIso);

    const update = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
        setError(null);
        setForm((current) => ({ ...current, [key]: value }));
    };

    const changeCountry = (iso: string) => {
        const country = countryByIso(iso);
        setForm((current) => ({
            ...current,
            countryIso: iso,
            phone: nationalDigits(current.phone, country.maxDigits),
        }));
    };

    const validate = () => {
        if (!form.packageId) return "Selecciona un paquete.";
        if (form.firstName.trim().length < 2) return "Escribe el nombre del participante.";
        if (form.lastName.trim().length < 2) return "Escribe el primer apellido.";
        if (form.email && !/^\S+@\S+\.\S+$/.test(form.email)) return "Escribe un correo válido.";
        if (form.phone.length < selectedCountry.minDigits || form.phone.length > selectedCountry.maxDigits) {
            return `El teléfono debe contener ${selectedCountry.minDigits === selectedCountry.maxDigits ? selectedCountry.minDigits : `${selectedCountry.minDigits} a ${selectedCountry.maxDigits}`} dígitos.`;
        }
        if (form.isStudent && form.isITHStudent && !form.controlNumber.trim()) return "Escribe el número de control.";
        if (form.isStudent && form.isITHStudent && !form.career) return "Selecciona una carrera.";
        if (form.isStudent && !form.isITHStudent && !form.institutionName.trim()) return "Escribe la institución.";
        return null;
    };

    const submit = async (allowDuplicate = false) => {
        const validation = validate();
        if (validation) {
            setError(validation);
            return;
        }
        setLoading(true);
        setError(null);
        setPossibleDuplicate(false);
        try {
            await api.registrations.create({
                packageId: form.packageId,
                firstName: form.firstName.trim(),
                lastName: form.lastName.trim(),
                secondLastName: form.secondLastName.trim() || null,
                email: form.email.trim().toLowerCase() || null,
                phone: `${selectedCountry.dialCode}${form.phone}`,
                isStudent: form.isStudent,
                academicLevel: form.isStudent ? form.academicLevel : "NOT_APPLICABLE",
                isITHStudent: form.isStudent && form.academicLevel === "UNIVERSITY" && form.isITHStudent,
                controlNumber: form.isStudent && form.isITHStudent ? form.controlNumber.trim() : null,
                institutionName: form.isStudent && !form.isITHStudent ? form.institutionName.trim() : null,
                career: form.isStudent && form.isITHStudent ? form.career : null,
                semester: form.isStudent && form.isITHStudent ? Number(form.semester) : null,
                notes: form.notes.trim() || null,
            }, allowDuplicate);
            navigate("/admin/participants", {
                replace: true,
                state: { toast: "Participante registrado correctamente como NO PAGADO." },
            });
        } catch (reason) {
            if (reason instanceof ApiError && reason.code === "POSSIBLE_DUPLICATE") setPossibleDuplicate(true);
            setError(reason instanceof ApiError ? reason.message : "No fue posible crear el participante.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="adminPage adminParticipantNew">
            <div className="participantNewLayout">
                <div className="participantNewMain">
                    <div className="participantNewIntro"><span className="participantNewIntro__eyebrow">NUEVO REGISTRO</span><h2>Datos del participante</h2><p>Completa la información necesaria para crear el registro.</p></div>

                    <section className="participantNewSection">
                        <header className="participantNewSection__header"><div className="participantNewSection__icon"><HiOutlineUser /></div><div><h3>Información personal</h3><p>Datos principales y medio de contacto.</p></div></header>
                        <div className="participantNewGrid">
                            <label className="participantField"><span>Nombre(s) *</span><div className="participantInputWrap"><HiOutlineUser /><input className="participantInput" value={form.firstName} onChange={(event) => update("firstName", event.target.value)} placeholder="Nombre" /></div></label>
                            <label className="participantField"><span>Primer apellido *</span><div className="participantInputWrap"><HiOutlineIdentification /><input className="participantInput" value={form.lastName} onChange={(event) => update("lastName", event.target.value)} placeholder="Apellido" /></div></label>
                            <label className="participantField"><span>Segundo apellido</span><div className="participantInputWrap"><HiOutlineIdentification /><input className="participantInput" value={form.secondLastName} onChange={(event) => update("secondLastName", event.target.value)} placeholder="Apellido" /></div></label>
                            <label className="participantField"><span>Correo electrónico</span><div className="participantInputWrap"><HiOutlineMail /><input className="participantInput" type="email" value={form.email} onChange={(event) => update("email", event.target.value)} placeholder="correo@ejemplo.com" /></div></label>
                            <label className="participantField participantField--wide"><span>Teléfono *</span><div className="participantPhoneInput"><HiOutlinePhone /><select value={form.countryIso} onChange={(event) => changeCountry(event.target.value)} aria-label="País y lada">{COUNTRY_CODES.map((country) => <option key={country.iso} value={country.iso}>{country.flag} {country.dialCode} · {country.name}</option>)}</select><input value={form.phone} onChange={(event) => update("phone", nationalDigits(event.target.value, selectedCountry.maxDigits))} inputMode="numeric" placeholder="Número de teléfono" /></div></label>
                        </div>
                    </section>

                    <section className="participantNewSection">
                        <header className="participantNewSection__header"><div className="participantNewSection__icon"><HiOutlineAcademicCap /></div><div><h3>Información académica</h3><p>Los campos cambian según el tipo de participante.</p></div></header>
                        <div className="participantNewGrid">
                            <div className="participantField"><span>¿Es estudiante?</span><div className="participantSegmented"><button type="button" className={form.isStudent ? "is-selected" : ""} onClick={() => setForm((current) => ({ ...current, isStudent: true, academicLevel: current.academicLevel === "NOT_APPLICABLE" ? "UNIVERSITY" : current.academicLevel }))}>Sí</button><button type="button" className={!form.isStudent ? "is-selected" : ""} onClick={() => setForm((current) => ({ ...current, isStudent: false, academicLevel: "NOT_APPLICABLE", isITHStudent: false }))}>No</button></div></div>
                            {form.isStudent && <label className="participantField"><span>Nivel</span><select className="participantSelect" value={form.academicLevel} onChange={(event) => setForm((current) => ({ ...current, academicLevel: event.target.value as AcademicLevel, isITHStudent: event.target.value === "UNIVERSITY" ? current.isITHStudent : false }))}><option value="HIGH_SCHOOL">Preparatoria</option><option value="UNIVERSITY">Universidad</option></select></label>}
                            {form.isStudent && form.academicLevel === "UNIVERSITY" && <div className="participantField"><span>¿Pertenece al ITH?</span><div className="participantSegmented"><button type="button" className={form.isITHStudent ? "is-selected" : ""} onClick={() => update("isITHStudent", true)}>Sí</button><button type="button" className={!form.isITHStudent ? "is-selected" : ""} onClick={() => update("isITHStudent", false)}>No</button></div></div>}
                            {form.isStudent && form.isITHStudent ? (
                                <>
                                    <label className="participantField"><span>Número de control *</span><input className="participantInput participantInput--plain" value={form.controlNumber} onChange={(event) => update("controlNumber", event.target.value)} placeholder="C00000000" /></label>
                                    <label className="participantField"><span>Semestre *</span><select className="participantSelect" value={form.semester} onChange={(event) => update("semester", event.target.value)}>{AVAILABLE_SEMESTERS.map((semester) => <option key={semester} value={semester}>{semester}.º</option>)}</select></label>
                                    <label className="participantField participantField--wide"><span>Carrera *</span><select className="participantSelect" value={form.career} onChange={(event) => update("career", event.target.value)}>{CAREERS.map((career) => <option key={career.value} value={career.value}>{career.label}</option>)}</select></label>
                                </>
                            ) : form.isStudent && <label className="participantField participantField--wide"><span>Institución *</span><input className="participantInput participantInput--plain" value={form.institutionName} onChange={(event) => update("institutionName", event.target.value)} placeholder="Nombre de la institución" /></label>}
                        </div>
                    </section>

                    <section className="participantNewSection participantNewSection--last">
                        <header className="participantNewSection__header"><div className="participantNewSection__icon"><HiOutlineDocumentText /></div><div><h3>Notas</h3><p>Información administrativa opcional.</p></div></header>
                        <label className="participantField"><textarea className="participantTextarea" value={form.notes} onChange={(event) => update("notes", event.target.value)} placeholder="Agregar una nota administrativa…" /></label>
                    </section>
                </div>

                <aside className="participantNewAside">
                    <section className="participantSideCard">
                        <header className="participantSideCard__header"><div><span>REGISTRO</span><h3>Paquete</h3></div><div className="participantSideCard__icon"><HiOutlineReceiptTax /></div></header>
                        <label className="participantField"><span>Paquete seleccionado</span><select className="participantSelect" value={form.packageId} onChange={(event) => update("packageId", event.target.value)}>{packages.data?.map((item) => <option key={item.id} value={item.id}>{item.name} · ${Number(item.price).toLocaleString("es-MX")}</option>)}</select></label>
                        {selectedPackage && <div className="participantPackageSummary"><div><span>Paquete</span><strong>{selectedPackage.name}</strong></div><div className="participantPackageSummary__price"><span>Precio</span><strong>{Number(selectedPackage.price).toLocaleString("es-MX", { style: "currency", currency: "MXN" })}</strong></div></div>}
                    </section>

                    <section className="participantSideCard participantSideCard--payment">
                        <header className="participantSideCard__header"><div><span>PAGO</span><h3>Estado inicial</h3></div><div className="participantSideCard__icon"><HiOutlineCash /></div></header>
                        <div className="participantInitialStatus"><span>NO PAGADO</span><p>Después de crear el registro, confirma la cantidad pagada desde el expediente del participante. La operación solicitará nuevamente tu contraseña y generará el carnet al completar el pago.</p></div>
                    </section>

                    <div className="participantNewActions">
                        <button type="button" className="participantSaveButton" disabled={loading || !form.firstName.trim() || !form.lastName.trim() || !form.phone || !form.packageId} onClick={() => void submit(false)}>{loading ? <span>Guardando participante…</span> : <><span className="participantSaveButton__icon"><HiCheck /></span><span className="participantSaveButton__text"><strong>Guardar participante</strong><small>Crear registro como NO PAGADO</small></span></>}</button>
                        {possibleDuplicate && <button type="button" className="participantDuplicateButton" disabled={loading} onClick={() => void submit(true)}>Crear de todas formas</button>}
                        <button type="button" className="participantCancelButton" onClick={() => navigate("/admin/participants")}>Cancelar registro</button>
                    </div>
                </aside>
            </div>

            {error && <div className="participantFormAlert participantFormAlert--error">{error}</div>}
            {possibleDuplicate && <div className="participantFormAlert participantFormAlert--warning"><strong>Posible duplicado.</strong><span>Verifica los datos antes de continuar.</span></div>}
        </div>
    );
}
