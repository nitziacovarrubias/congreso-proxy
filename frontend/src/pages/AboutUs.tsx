import './AboutUs.css';

const AboutUs = () => {
  return (
    <>
      <div className="card">
        <div className="info">
          <h2 className='header'>La innovación está aquí</h2>
          <p>
            Conecta con mentes brillantes y forma parte de la revolución tecnológica.
            Explora las tendencias más innovadoras en un evento diseñado para líderes, estudiantes y apasionados de la informática y los sistemas. Vive cinco días llenos de inspiración, aprendizaje y oportunidades reales para impulsar tu futuro.
          </p>

          <ul className="info__ul">
            <li>
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="icon">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 18v-5.25m0 0a6.01 6.01 0 0 0 1.5-.189m-1.5.189a6.01 6.01 0 0 1-1.5-.189m3.75 7.478a12.06 12.06 0 0 1-4.5 0m3.75 2.383a14.406 14.406 0 0 1-3 0M14.25 18v-.192c0-.983.658-1.823 1.508-2.316a7.5 7.5 0 1 0-7.517 0c.85.493 1.509 1.333 1.509 2.316V18"></path></svg>
              <span><b>Conferencias internacionales y regionales</b> Ponencias con expertos en IA, ciberseguridad, desarrollo web y más.</span>
            </li>
            <li>
              ✅
              <span><b>Talleres prácticos e innovadores</b> Actividades enfocadas en herramientas actuales del sector tech.</span>
            </li>
            <li>
              ✅
              <span><b>Networking estratégico</b> Conecta con empresas, startups, universidades y otros asistentes clave.</span>
            </li>
            <li>
              ✅
              <span><b>Kit conmemorativo exclusivo</b> Recibe un paquete de bienvenida con material oficial y sorpresas.</span>
            </li>
          </ul>
        </div>
        <div className="img-container">
          
        </div>
      </div>
    </>
  );
}

export default AboutUs;
