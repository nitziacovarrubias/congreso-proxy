import './AboutUs.css';
import AboutHighlights from './AboutHighlights.tsx';
import AboutVideo from './AboutVideo.tsx';
import proxyVideo from './assets/video/proxy_2024.mp4';
import proxyPoster from './assets/img/proxy_poster.jpg';

const AboutUs = () => {
  return (
    <section id="about" className="about">
      <div className="about__card">
        <div className="about__info">
          <h2 className="about__header">La innovación está aquí</h2>

          <p className="about__lead">
            El Congreso PROXY es un evento académico de tecnología que reúne a estudiantes,
            profesionistas y empresas del sector para explorar tendencias actuales y fortalecer
            la formación profesional a través de conferencias y talleres.
          </p>

          <AboutHighlights />

          <div className="about__callout">
            <h3 className="about__calloutTitle">
              Vive una semana de aprendizaje y tecnología
            </h3>

            <p className="about__calloutText">
              Durante una semana, el Congreso PROXY ofrece conferencias y talleres presenciales
              diseñados para complementar la formación académica y acercar a los asistentes
              al entorno profesional.
            </p>

            <a href="#paquetes" className="about__calloutLink">
              Conoce el programa →
            </a>
          </div>
        </div>

        <AboutVideo
          src={proxyVideo}
          poster={proxyPoster}
        />
      </div>
    </section>
  );
};

export default AboutUs;
