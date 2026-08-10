import { Link } from "react-router-dom";
import "./LegalPage.css";

export default function LegalPage() {
    return (
        <main className="legalPage">
            <header><Link to="/">← Volver al Congreso PROXY</Link><img src="/logo.png" alt="PROXY" /></header>
            <article>
                <p className="legalPage__eyebrow">INFORMACIÓN LEGAL</p>
                <h1>Aviso y condiciones de registro</h1>
                <section id="privacidad"><h2>Aviso de privacidad</h2><p>Los datos enviados se utilizan para gestionar tu solicitud, confirmar el pago, emitir el carnet y operar las asistencias del Congreso PROXY. El QR contiene únicamente un token aleatorio y no incluye datos personales. Puedes solicitar corrección o eliminación lógica escribiendo a congresoproxy@gmail.com.</p></section>
                <section id="terminos"><h2>Términos y condiciones</h2><p>Enviar la solicitud no reserva ni confirma el boleto. La participación queda confirmada cuando el equipo valida el pago y activa el carnet. Los talleres y visitas pueden tener cupo limitado.</p></section>
                <section id="reembolsos"><h2>Política de reembolsos</h2><p>Las solicitudes de cancelación y reembolso se revisan de manera individual por el equipo organizador. Contacta al canal oficial e incluye tu folio para recibir seguimiento.</p></section>
            </article>
        </main>
    );
}