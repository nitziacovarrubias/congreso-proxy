import '../components/AboutUs/AboutUs.css';
import AboutVideo from '../components/AboutUs/AboutVideo.tsx';
import proxyVideo from '../assets/video/proxy_2026.mp4';
import proxyPoster from '../assets/img/proxy_poster.png';

const AboutUs = () => {
  return (
    <>
      <div className="home-wave" aria-hidden="true">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 320" preserveAspectRatio="none">
          <path
            fill="#02071d"
            fillOpacity="1"
            d="M0,96L30,112C60,128,120,160,180,160C240,160,300,128,360,138.7C420,149,480,203,540,192C600,181,660,107,720,85.3C780,64,840,96,900,112C960,128,1020,128,1080,149.3C1140,171,1200,213,1260,197.3C1320,181,1380,107,1410,69.3L1440,32L1440,0L1410,0C1380,0,1320,0,1260,0C1200,0,1140,0,1080,0C1020,0,960,0,900,0C840,0,780,0,720,0C660,0,600,0,540,0C480,0,420,0,360,0C300,0,240,0,180,0C120,0,60,0,30,0L0,0Z"
          />
        </svg>
      </div>

      <section id="acerca-de" className="about">
        <div className="about__container">
          <div className="about__grid">
            <div className="about__left">
              <header className="about__header">
                <div className="about__kicker">Acerca de</div>

                <div className="about__titleWrap">
                  <h2 className="about__title header__title">Por qué asistir</h2>
                  <p className="about__sub">
                    Una experiencia diseñada para aprender haciendo, conectar con la industria y llevar tu
                    formación profesional al siguiente nivel.
                  </p>
                </div>
              </header>
              
              <div className="about__sections">
                <article className="about__section">
                  <h3 className="about__sectionTitle">Conferencias con expertos</h3>
                  <p className="about__sectionText">
                    Charlas con profesionales, egresados y empresas del sector que comparten experiencias
                    reales y aprendizajes del entorno laboral actual.
                  </p>
                </article>

                <article className="about__section">
                  <h3 className="about__sectionTitle">Talleres prácticos</h3>
                  <p className="about__sectionText">
                    Sesiones enfocadas en aplicar herramientas, metodologías y buenas prácticas utilizadas
                    hoy en la industria tecnológica.
                  </p>
                </article>

                <article className="about__section">
                  <h3 className="about__sectionTitle">Visitas empresariales</h3>
                  <p className="about__sectionText">
                    Conoce de cerca cómo operan empresas del sector, sus procesos, equipos y entornos de trabajo.
                  </p>
                </article>

                <article className="about__section">
                  <h3 className="about__sectionTitle">Networking y eventos sociales</h3>
                  <p className="about__sectionText">
                    Espacios para convivir, intercambiar ideas y crear conexiones con estudiantes, ponentes y patrocinadores.
                  </p>
                </article>

                <article className="about__section">
                  <h3 className="about__sectionTitle">
                    Lo que aprenderás en PROXY 2026
                  </h3>

                  <ul className="about__topicsStripe">
                    <li>Inteligencia artificial aplicada a productos y procesos</li>
                    <li>Automatización, DevOps y trabajo en equipo</li>
                    <li>Desarrollo web y aplicaciones modernas</li>
                    <li>Backend, APIs y bases de datos</li>
                    <li>Ciberseguridad y buenas prácticas en sistemas</li>
                  </ul>
                </article>

                <article className="about__section">
                  <h3 className="about__sectionTitle">Constancia y comunidad</h3>
                  <p className="about__sectionText">
                    Participación con constancia y acceso a la comunidad PROXY, incluso después del evento.
                  </p>
                </article>
              </div>

              <div className="about__links">
                <a href="#paquetes" className="about__link">Ver paquetes →</a>
                <a href="#conferencistas" className="about__link about__link--muted">Ver conferencistas →</a>
              </div>
            </div>

            <aside className="about__right">
              <AboutVideo src={proxyVideo} poster={proxyPoster} />
            </aside>
          </div>
        </div>
      </section>
    </>
  );
};

export default AboutUs;
