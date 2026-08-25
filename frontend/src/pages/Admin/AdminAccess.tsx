import "./AdminAccess.css";

export default function AdminAccess() {
    return (
        <section className="adminAccess">
            <div className="adminAccess__panel">
                <h3 className="adminAccess__title">Accesos por paquete</h3>
                <p className="adminAccess__subtitle">
                    Define qué paquetes pueden entrar a cada taller. Megabyte no requiere asistencias.
                </p>

                <div className="adminAccess__card">
                    <div className="adminAccess__cardTitle">Matriz</div>
                    <div className="adminAccess__cardText">
                        UI lista. Luego conectamos a POST /sessions/:id/access con packages: [GIGABYTE, TERABYTE, PETABYTE].
                    </div>
                </div>
            </div>
        </section>
    );
}