export default function AdminSessions() {
    return (
        <section style={{ marginTop: 16 }}>
            <div className="panel">
                <h3 className="panelTitle">Sesiones</h3>
                <p className="panelSub">
                    Crea conferencias y talleres. Los talleres se restringen por paquete en “Accesos”.
                </p>

                <div className="card">
                    <div className="cardT">Modo</div>
                    <div className="cardS">UI lista. Después conectamos a GET/POST /sessions.</div>
                </div>
            </div>
        </section>
    );
}
