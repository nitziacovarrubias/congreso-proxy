import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, openBadgePdf } from "../../lib/apiClient";
import type { CareerValue, PackageTier, ParticipantType } from "../../lib/types";
import { CAREERS } from "../../lib/careers";


export default function AdminParticipantNew() {
    const nav = useNavigate();

    const [type, setType] = useState<ParticipantType>("GENERAL");
    const [pkg, setPkg] = useState<PackageTier>("MEGABYTE");

    const [fullName, setFullName] = useState("");
    const [email, setEmail] = useState("");

    const [controlNumber, setControlNumber] = useState("");
    const [semester, setSemester] = useState<number>(1);
    const [career, setCareer] = useState<CareerValue>("ING_SISTEMAS_COMPUTACIONALES");

    const [loading, setLoading] = useState(false);
    const [err, setErr] = useState<string | null>(null);

    const validate = () => {
        if (!fullName.trim()) return "Falta el nombre";
        if (!email.trim()) return "Falta el correo";
        if (type === "ITH_STUDENT") {
            if (!controlNumber.trim()) return "Falta el número de control";
            if (!semester || semester < 1) return "Semestre inválido";
        }
        return null;
    };

    const onSubmit = async () => {
        const v = validate();
        if (v) return setErr(v);

        setErr(null);
        setLoading(true);
        try {
            const payload = {
                fullName: fullName.trim(),
                email: email.trim().toLowerCase(),
                type,
                package: pkg,
                ...(type === "ITH_STUDENT"
                    ? {
                        controlNumber: controlNumber.trim(),
                        semester,
                        career,
                    }
                    : {}),
            };


            const created = await api.createParticipant(payload);

            const ticketId = created?.ticket?.id ?? created?.ticketId ?? null;

            if (ticketId) {
            // esto abre con auth correcto
            await openBadgePdf(ticketId);
            }

            nav("/admin/participants", { replace: true });

        } catch (e: any) {
            setErr(e?.message || "No se pudo crear el participante");
        } finally {
            setLoading(false);
        }
    };

    return (
        <section style={{ marginTop: 16 }}>
            <div className="panel">
                <h3 className="panelTitle">Alta de participante</h3>
                <p className="panelSub">
                    Captura para ventas físicas. Se genera ticket con folio + QR.
                </p>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    <div>
                        <div className="cardT">Nombre completo</div>
                        <input
                            className="search"
                            style={{ width: "100%", marginTop: 8 }}
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            placeholder="Ej. Nitzia Covarrubias"
                        />
                    </div>

                    <div>
                        <div className="cardT">Correo</div>
                        <input
                            className="search"
                            style={{ width: "100%", marginTop: 8 }}
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="correo@dominio.com"
                        />
                    </div>

                    <div>
                        <div className="cardT">Tipo de acceso</div>
                        <select
                            className="search"
                            style={{ width: "100%", marginTop: 8 }}
                            value={type}
                            onChange={(e) => setType(e.target.value as ParticipantType)}
                        >
                            <option value="GENERAL">General</option>
                            <option value="ITH_STUDENT">Estudiante ITH</option>
                        </select>
                    </div>

                    <div>
                        <div className="cardT">Paquete</div>
                        <select
                            className="search"
                            style={{ width: "100%", marginTop: 8 }}
                            value={pkg}
                            onChange={(e) => setPkg(e.target.value as PackageTier)}
                        >
                            <option value="MEGABYTE">MEGABYTE</option>
                            <option value="GIGABYTE">GIGABYTE</option>
                            <option value="TERABYTE">TERABYTE</option>
                            <option value="PETABYTE">PETABYTE</option>
                        </select>
                    </div>
                </div>

                {type === "ITH_STUDENT" && (
                    <div style={{ marginTop: 14 }} className="card">
                        <div className="cardT">Datos ITH</div>

                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginTop: 12 }}>
                            <div>
                                <div className="cardT" style={{ opacity: 0.9 }}>No. Control</div>
                                <input
                                    className="search"
                                    style={{ width: "100%", marginTop: 8 }}
                                    value={controlNumber}
                                    onChange={(e) => setControlNumber(e.target.value)}
                                    placeholder="Ej. 23330494"
                                />
                            </div>

                            <div>
                                <div className="cardT" style={{ opacity: 0.9 }}>Semestre</div>
                                <input
                                    className="search"
                                    style={{ width: "100%", marginTop: 8 }}
                                    type="number"
                                    min={1}
                                    max={12}
                                    value={semester}
                                    onChange={(e) => setSemester(Number(e.target.value))}
                                />
                            </div>

                            <div>
                                <div className="cardT" style={{ opacity: 0.9 }}>Carrera</div>
                                <select
                                    className="search"
                                    style={{ width: "100%", marginTop: 8 }}
                                    value={career}
                                    onChange={(e) => setCareer(e.target.value as CareerValue)}
                                >
                                    {CAREERS.map((c) => (
                                        <option key={c.value} value={c.value}>
                                            {c.label}
                                        </option>
                                    ))}
                                </select>
                            </div>

                        </div>
                    </div>
                )}

                <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 14 }}>
                    <button className="btnGhost" onClick={() => nav("/admin/participants")}>Cancelar</button>
                    <button className="btn" onClick={onSubmit} disabled={loading}>
                        {loading ? "Creando..." : "Crear + Generar"}
                    </button>
                </div>

                {err && <div className="alert" style={{ marginTop: 12 }}>{err}</div>}
            </div>
        </section>
    );
}
