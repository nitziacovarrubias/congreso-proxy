import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Table from "../../components/Admin/Table";
import Pill from "../../components/Admin/Pill";
import { api, openBadgePdf, type ParticipantRow } from "../../lib/apiClient";

function Toast({ msg, onClose }: { msg: string; onClose: () => void }) {
    return (
        <div className="alert" style={{ marginTop: 12, display: "flex", justifyContent: "space-between", gap: 10 }}>
            <span>{msg}</span>
            <button className="btnGhost" onClick={onClose}>OK</button>
        </div>
    );
}

export default function AdminParticipants() {
    const nav = useNavigate();
    const loc = useLocation() as any;

    const [q, setQ] = useState("");
    const [loading, setLoading] = useState(false);
    const [items, setItems] = useState<ParticipantRow[]>([]);
    const [err, setErr] = useState<string | null>(null);

    const [toast, setToast] = useState<string | null>(loc?.state?.toast || null);

    const openBadgeTicketId = loc?.state?.openBadgeTicketId as number | null;

    const fetchList = async () => {
        setErr(null);
        setLoading(true);
        try {
            const res = await api.listParticipants(q.trim());
            setItems(res.items || []);
        } catch (e: any) {
            setErr(e?.message || "No se pudo cargar participantes");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchList();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // si vienes de “crear” y hay ticketId, abre carnet en nueva pestaña
    useEffect(() => {
        if (openBadgeTicketId) {
            openBadgePdf(openBadgeTicketId).catch((e: any) => {
                setErr(e?.message || "No se pudo abrir el carnet");
            });
            // limpia state para que no se reabra si recargas
            nav(".", { replace: true, state: {} });
        }
    }, [openBadgeTicketId, nav]);

    const filtered = useMemo(() => items, [items]);

    return (
        <section style={{ marginTop: 16 }}>
            <div className="panel">
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                    <div>
                        <h3 className="panelTitle">Participantes</h3>
                        <p className="panelSub">
                            Busca por nombre/correo/folio. Abre el carnet PDF con un click.
                        </p>
                    </div>
                    <Pill>{loading ? "Cargando" : "Listo"}</Pill>
                </div>

                <div style={{ display: "flex", gap: 10, marginTop: 12, flexWrap: "wrap" }}>
                    <input
                        className="search"
                        value={q}
                        onChange={(e) => setQ(e.target.value)}
                        placeholder="Buscar…"
                        style={{ flex: "1 1 280px" }}
                    />
                    <button className="btnGhost" onClick={fetchList} disabled={loading}>
                        {loading ? "..." : "Buscar"}
                    </button>
                    <button className="btn" onClick={() => nav("/admin/participants/new")}>
                        Nuevo
                    </button>
                </div>

                {toast && <Toast msg={toast} onClose={() => setToast(null)} />}
                {err && <div className="alert" style={{ marginTop: 12 }}>{err}</div>}

                <div style={{ marginTop: 12 }}>
                    <Table>
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Folio</th>
                                    <th>Nombre</th>
                                    <th>Correo</th>
                                    <th>Tipo</th>
                                    <th>Paquete</th>
                                    <th style={{ textAlign: "right" }}>Acciones</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filtered.map((p) => {
                                    const ticketId = p.ticket?.id;
                                    const folio = p.ticket?.folio || "—";
                                    const pkg = p.ticket?.package || "—";

                                    return (
                                        <tr key={p.id}>
                                            <td><b>{folio}</b></td>
                                            <td>{p.fullName}</td>
                                            <td style={{ color: "rgba(255,255,255,.78)" }}>{p.email}</td>
                                            <td>{p.type === "ITH_STUDENT" ? "Estudiante ITH" : "General"}</td>
                                            <td>{pkg}</td>
                                            <td>
                                                <div className="rowActions">
                                                    <button
                                                        className="btnGhost"
                                                        disabled={!ticketId}
                                                        onClick={() =>
                                                            ticketId &&
                                                            openBadgePdf(ticketId).catch((e: any) => {
                                                                setErr(e?.message || "No se pudo abrir el carnet");
                                                            })
                                                        }
                                                    >
                                                        Ver carnet
                                                    </button>
                                                    <button className="btnGhost" onClick={() => alert("Detalle después (próximo módulo)")}>
                                                        Detalle
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}

                                {!loading && filtered.length === 0 && (
                                    <tr>
                                        <td colSpan={6} style={{ color: "rgba(255,255,255,.70)" }}>
                                            No hay participantes aún. Crea el primero con “Nuevo”.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </Table>
                </div>
            </div>
        </section>
    );
}