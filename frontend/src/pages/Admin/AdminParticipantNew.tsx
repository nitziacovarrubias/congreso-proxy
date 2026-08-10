import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { HiCheck, HiOutlineCash, HiOutlineUser } from "react-icons/hi";
import { api, ApiError } from "../../lib/apiClient";
import type { AcademicLevel, PaymentMethod, PaymentStatus } from "../../lib/types";

export default function AdminParticipantNew() {
    const navigate = useNavigate();
    const packages = useQuery({ queryKey: ["public-packages"], queryFn: api.public.packages });
    const [form, setForm] = useState({
        packageId: "", firstName: "", lastName: "", secondLastName: "", email: "", phone: "",
        isStudent: true, academicLevel: "UNIVERSITY" as AcademicLevel, isITHStudent: true,
        controlNumber: "", institutionName: "", career: "Ingeniería en Sistemas Computacionales", semester: "1",
        notes: "", paymentMethod: "BANK_TRANSFER" as PaymentMethod, paymentStatus: "CONFIRMED" as PaymentStatus,
        paymentAmount: "", paymentReference: "", paymentNotes: "",
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [possibleDuplicate, setPossibleDuplicate] = useState(false);

    useEffect(() => {
        if (!form.packageId && packages.data?.[0]) setForm((current) => ({ ...current, packageId: packages.data![0]!.id, paymentAmount: String(packages.data![0]!.price) }));
    }, [packages.data, form.packageId]);

    const update = (key: string, value: string | boolean) => setForm((current) => ({ ...current, [key]: value }));
    const choosePackage = (packageId: string) => {
        const selected = packages.data?.find((item) => item.id === packageId);
        setForm((current) => ({ ...current, packageId, paymentAmount: selected ? String(selected.price) : current.paymentAmount }));
    };

    const submit = async (allowDuplicate = false) => {
        setLoading(true); setError(null); setPossibleDuplicate(false);
        try {
            await api.registrations.create({
                packageId: form.packageId,
                firstName: form.firstName.trim(), lastName: form.lastName.trim(), secondLastName: form.secondLastName.trim() || null,
                email: form.email.trim() || null, phone: form.phone,
                isStudent: form.isStudent,
                academicLevel: form.isStudent ? form.academicLevel : "NOT_APPLICABLE",
                isITHStudent: form.isStudent && form.academicLevel === "UNIVERSITY" && form.isITHStudent,
                controlNumber: form.isITHStudent ? form.controlNumber.trim() : null,
                institutionName: form.isStudent && !form.isITHStudent ? form.institutionName.trim() : null,
                career: form.isITHStudent ? form.career.trim() : null,
                semester: form.isITHStudent ? Number(form.semester) : null,
                notes: form.notes.trim() || null,
                payment: Number(form.paymentAmount) >= 0 ? {
                    amount: Number(form.paymentAmount), currency: "MXN", method: form.paymentMethod, status: form.paymentStatus,
                    reference: form.paymentReference.trim() || null, notes: form.paymentNotes.trim() || null,
                } : undefined,
            }, allowDuplicate);
            navigate("/admin/participants", { replace: true, state: { toast: "Participante registrado correctamente." } });
        } catch (reason) {
            if (reason instanceof ApiError && reason.code === "POSSIBLE_DUPLICATE") setPossibleDuplicate(true);
            setError(reason instanceof ApiError ? reason.message : "No se pudo crear el participante.");
        } finally { setLoading(false); }
    };

    return (
        <div className="adminPage">
            <section className="adminPanel">
                <header className="adminPanel__header"><div><h2><HiOutlineUser /> Datos del participante</h2><p>Los campos académicos cambian según la selección.</p></div></header>
                <div className="adminFormGrid">
                    <label className="adminField"><span>Nombre(s) *</span><input className="adminInput" value={form.firstName} onChange={(event) => update("firstName", event.target.value)} /></label>
                    <label className="adminField"><span>Primer apellido *</span><input className="adminInput" value={form.lastName} onChange={(event) => update("lastName", event.target.value)} /></label>
                    <label className="adminField"><span>Segundo apellido</span><input className="adminInput" value={form.secondLastName} onChange={(event) => update("secondLastName", event.target.value)} /></label>
                    <label className="adminField"><span>Teléfono *</span><input className="adminInput" value={form.phone} onChange={(event) => update("phone", event.target.value)} placeholder="+52 662 000 0000" /></label>
                    <label className="adminField"><span>Correo</span><input className="adminInput" type="email" value={form.email} onChange={(event) => update("email", event.target.value)} /></label>
                    <label className="adminField"><span>Paquete *</span><select className="adminSelect" value={form.packageId} onChange={(event) => choosePackage(event.target.value)}>{packages.data?.map((item) => <option key={item.id} value={item.id}>{item.name} · ${item.price}</option>)}</select></label>
                    <div className="adminField"><span>¿Es estudiante?</span><div className="adminChoice"><button type="button" className={form.isStudent ? "is-selected" : ""} onClick={() => update("isStudent", true)}>Sí</button><button type="button" className={!form.isStudent ? "is-selected" : ""} onClick={() => { update("isStudent", false); update("academicLevel", "NOT_APPLICABLE"); update("isITHStudent", false); }}>No</button></div></div>
                    {form.isStudent && <label className="adminField"><span>Nivel</span><select className="adminSelect" value={form.academicLevel} onChange={(event) => { update("academicLevel", event.target.value); if (event.target.value === "HIGH_SCHOOL") update("isITHStudent", false); }}><option value="HIGH_SCHOOL">Preparatoria</option><option value="UNIVERSITY">Universidad</option></select></label>}
                    {form.isStudent && form.academicLevel === "UNIVERSITY" && <div className="adminField"><span>¿Pertenece al ITH?</span><div className="adminChoice"><button type="button" className={form.isITHStudent ? "is-selected" : ""} onClick={() => update("isITHStudent", true)}>Sí</button><button type="button" className={!form.isITHStudent ? "is-selected" : ""} onClick={() => update("isITHStudent", false)}>No</button></div></div>}
                    {form.isStudent && form.isITHStudent ? <><label className="adminField"><span>Número de control *</span><input className="adminInput" value={form.controlNumber} onChange={(event) => update("controlNumber", event.target.value)} /></label><label className="adminField"><span>Semestre *</span><input className="adminInput" type="number" min="1" max="20" value={form.semester} onChange={(event) => update("semester", event.target.value)} /></label><label className="adminField adminField--wide"><span>Carrera *</span><input className="adminInput" value={form.career} onChange={(event) => update("career", event.target.value)} /></label></> : form.isStudent && <label className="adminField adminField--wide"><span>Institución *</span><input className="adminInput" value={form.institutionName} onChange={(event) => update("institutionName", event.target.value)} /></label>}
                    <label className="adminField adminField--wide"><span>Notas administrativas</span><textarea className="adminTextarea" value={form.notes} onChange={(event) => update("notes", event.target.value)} /></label>
                </div>
            </section>

            <section className="adminPanel" style={{ marginTop: 15 }}>
                <header className="adminPanel__header"><div><h2><HiOutlineCash /> Pago manual</h2><p>Si queda confirmado, el sistema confirma al participante y activa su carnet.</p></div></header>
                <div className="adminFormGrid">
                    <label className="adminField"><span>Importe</span><input className="adminInput" type="number" min="0" step="0.01" value={form.paymentAmount} onChange={(event) => update("paymentAmount", event.target.value)} /></label>
                    <label className="adminField"><span>Método</span><select className="adminSelect" value={form.paymentMethod} onChange={(event) => update("paymentMethod", event.target.value)}><option value="BANK_TRANSFER">Transferencia</option><option value="CASH">Efectivo</option><option value="OTHER">Otro</option></select></label>
                    <label className="adminField"><span>Estado</span><select className="adminSelect" value={form.paymentStatus} onChange={(event) => update("paymentStatus", event.target.value)}><option value="CONFIRMED">Confirmado</option><option value="REPORTED">Reportado</option><option value="PENDING">Pendiente</option></select></label>
                    <label className="adminField"><span>Referencia</span><input className="adminInput" value={form.paymentReference} onChange={(event) => update("paymentReference", event.target.value)} /></label>
                    <label className="adminField adminField--wide"><span>Notas del pago</span><textarea className="adminTextarea" value={form.paymentNotes} onChange={(event) => update("paymentNotes", event.target.value)} /></label>
                </div>
            </section>

            {error && <div className="adminAlert adminAlert--error">{error}</div>}
            {possibleDuplicate && <div className="adminAlert"><b>Posible duplicado:</b> verifica los datos. Si corresponde a otra persona, puedes continuar explícitamente.</div>}
            <div className="adminFormActions"><button className="adminButton adminButton--ghost" onClick={() => navigate("/admin/participants")}>Cancelar</button>{possibleDuplicate && <button className="adminButton adminButton--danger" disabled={loading} onClick={() => void submit(true)}>Crear de todas formas</button>}<button className="adminButton" disabled={loading || !form.firstName.trim() || !form.lastName.trim() || !form.phone.trim() || !form.packageId} onClick={() => void submit(false)}>{loading ? "Guardando…" : <><HiCheck /> Guardar participante</>}</button></div>
        </div>
    );
}