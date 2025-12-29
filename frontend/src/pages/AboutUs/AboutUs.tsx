import './AboutUs.css';
import AboutHighlights from './AboutHighlights.tsx';
import AboutVideo from './AboutVideo.tsx';
import proxyVideo from './assets/video/proxy_2024.mp4';
import proxyPoster from './assets/img/proxy_poster.jpg';

const AboutUs = () => {
  return (
    <>
      <div className="home-wave" aria-hidden="true">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 320" preserveAspectRatio="none">
          <path
            fill="#360b29"
            fillOpacity="1"
            d="M0,96L30,112C60,128,120,160,180,160C240,160,300,128,360,138.7C420,149,480,203,540,192C600,181,660,107,720,85.3C780,64,840,96,900,112C960,128,1020,128,1080,149.3C1140,171,1200,213,1260,197.3C1320,181,1380,107,1410,69.3L1440,32L1440,0L1410,0C1380,0,1320,0,1260,0C1200,0,1140,0,1080,0C1020,0,960,0,900,0C840,0,780,0,720,0C660,0,600,0,540,0C480,0,420,0,360,0C300,0,240,0,180,0C120,0,60,0,30,0L0,0Z"
          />
        </svg>
      </div>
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
    </>
  );
};

export default AboutUs;
