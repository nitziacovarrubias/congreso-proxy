export default function AdminAccess() {
    return (
        <section style={{ marginTop: 16 }}>
            <div className="panel">
                <h3 className="panelTitle">Accesos por paquete</h3>
                <p className="panelSub">
                    Define qué paquetes pueden entrar a cada taller. Megabyte no requiere asistencias.
                </p>

                <div className="card">
                    <div className="cardT">Matriz</div>
                    <div className="cardS">
                        UI lista. Luego conectamos a POST /sessions/:id/access con packages: [GIGABYTE, TERABYTE, PETABYTE].
                    </div>
                </div>
            </div>
        </section>
    );
}
