import StatCard from "../../components/Admin/StatCard";
import Pill from "../../components/Admin/Pill";

export default function AdminDashboard() {
    return (
        <>
            <div className="cards">
                <StatCard title="Participantes" value="—" subtitle="Total registrados (hoy)" right={<Pill>Live</Pill>} />
                <StatCard title="Check-in" value="—" subtitle="Entradas validadas" />
                <StatCard title="Asistencias" value="—" subtitle="Registros por sesiones" />
                <StatCard title="Constancias" value="—" subtitle="Listos para emitir" />
            </div>

            <div className="grid2">
                <section className="panel">
                    <h3 className="panelTitle">Acciones rápidas</h3>
                    <p className="panelSub">
                        Atajos para operar rápido el congreso (altas, carnets, sesiones, accesos).
                    </p>

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                        <div className="card">
                            <div className="cardT">Alta rápida</div>
                            <div className="cardV" style={{ fontSize: 16, marginTop: 10 }}>Crear participante</div>
                            <div className="cardS">GENERAL / ITH + paquete + carnet.</div>
                        </div>
                        <div className="card">
                            <div className="cardT">Operación</div>
                            <div className="cardV" style={{ fontSize: 16, marginTop: 10 }}>Definir sesiones</div>
                            <div className="cardS">Conferencias y talleres activos.</div>
                        </div>
                        <div className="card">
                            <div className="cardT">Control</div>
                            <div className="cardV" style={{ fontSize: 16, marginTop: 10 }}>Accesos por paquete</div>
                            <div className="cardS">Giga/Tera/Peta a talleres.</div>
                        </div>
                        <div className="card">
                            <div className="cardT">Entrega</div>
                            <div className="cardV" style={{ fontSize: 16, marginTop: 10 }}>Carnets PDF</div>
                            <div className="cardS">Preview y envío por correo (después).</div>
                        </div>
                    </div>
                </section>

                <section className="panel">
                    <h3 className="panelTitle">Estado del sistema</h3>
                    <p className="panelSub">Checklist rápido para que el evento opere sin fricción.</p>

                    <div style={{ display: "grid", gap: 10 }}>
                        <div className="card">
                            <div className="cardT">Backend</div>
                            <div className="cardS">Auth, tickets, sesiones y asistencias listos.</div>
                        </div>
                        <div className="card">
                            <div className="cardT">Staff Flow</div>
                            <div className="cardS">Scan → ver acceso → registrar asistencia.</div>
                        </div>
                        <div className="card">
                            <div className="cardT">Paquetes</div>
                            <div className="cardS">Megabyte: solo validación · Giga/Tera/Peta: asistencias.</div>
                        </div>
                    </div>
                </section>
            </div>
        </>
    );
}
