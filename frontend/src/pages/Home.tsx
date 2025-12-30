import './Home.css'
import { useRef, useEffect, useState } from 'react'
import RetroButton from '../components/RetroButton.tsx';
import SponsorsMarquee from '../components/SponsorsMarquee.tsx';
import idx_0 from '../assets/img/background.png'
import idx_1 from '../assets/img/sunlight-rays.png'
import idx_2 from '../assets/img/idx_1.svg'
import idx_3 from '../assets/img/idx_2.svg'
import idx_4 from '../assets/img/idx_3.svg'
import idx_5 from '../assets/img/idx_4.svg'
import idx_6 from '../assets/img/idx_5.svg'
import idx_7 from '../assets/img/idx_6.svg'
import idx_8 from '../assets/img/clouds.svg'
import alio from '../assets/sponsors/alio_it.png';
import aviada from '../assets/sponsors/aviada.webp';
import cg from '../assets/sponsors/cg_automatizacion.png';
import ford from '../assets/sponsors/ford.png';
import ieee from '../assets/sponsors/ieee_ras.webp';
import interlogic from '../assets/sponsors/interlogic.svg';
import intugo from '../assets/sponsors/intugo.svg';
import necodex from '../assets/sponsors/necodex.avif';
import pinnacle from '../assets/sponsors/pinnacle_aerospace.png';

const IMAGES = [
  { src: idx_0, speedx: 0.3, speedy: 0.38, distance: -200, scale: 1.15 },
  { src: idx_1, speedx: 0.25, speedy: 0.32, distance: 850, scale: 1 },
  { src: idx_2, speedx: 0.125, speedy: 0.305, distance: 1100, scale: 1 },
  { src: idx_3, speedx: 0.16, speedy: 0.28, distance: 1400, scale: 1 },
  { src: idx_4, speedx: 0.1, speedy: 0.155, distance: 1700, scale: 1 },
  { src: idx_5, speedx: 0.065, speedy: 0.11, distance: 1800, scale: 1 },
  { src: idx_6, speedx: 0.135, speedy: 0.105, distance: 1900, scale: 1 },
  { src: idx_7, speedx: 0.08, speedy: 0.1, distance: 2000, scale: 1 },
  { src: idx_8, speedx: 0.059, speedy: 0.08, distance: 2300, scale: 1 },
];

const SPONSORS = [
  { src: alio, alt: 'Alio IT' },
  { src: aviada, alt: 'Aviada' },
  { src: cg, alt: 'CG Automatización' },
  { src: ford, alt: 'Ford' },
  { src: ieee, alt: 'IEEE RAS' },
  { src: interlogic, alt: 'Interlogic' },
  { src: intugo, alt: 'Intugo' },
  { src: necodex, alt: 'Necodex' },
  { src: pinnacle, alt: 'Pinnacle Aerospace' },
];


const TARGET_DATE = new Date('2026-10-26T09:00:00');

type Countdown = { days: number; hours: number; minutes: number; seconds: number };

const pad2 = (n: number) => String(n).padStart(2, '0');

const getCountdown = (): Countdown => {
  const now = new Date().getTime();
  const diff = Math.max(0, TARGET_DATE.getTime() - now);

  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return { days, hours, minutes, seconds };
};

const Home = () => {
  const year = new Date().getFullYear();
  const xValue = useRef(0);
  const yValue = useRef(0);

  const [countdown, setCountdown] = useState<Countdown>(() => getCountdown());

  const parallaxRefs = useRef<(HTMLImageElement | HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

    const applyParallax = () => {
      parallaxRefs.current.forEach(el => {
        if (!el) return;

        const speedx = parseFloat(el.dataset.speedx ?? '1');
        const speedy = parseFloat(el.dataset.speedy ?? '1');
        const scale = parseFloat(el.dataset.scale ?? '1');

        el.style.transform = `
          translateX(calc(-50% + ${xValue.current * speedx}px))
          translateY(calc(-50% + ${yValue.current * speedy}px))
          scale(${scale})
        `;
      });
    };

    const handleMouseMove = (e: MouseEvent) => {
      xValue.current = clamp(e.clientX - window.innerWidth / 2, -250, 250);
      yValue.current = clamp(e.clientY - window.innerHeight / 2, -180, 180);
      applyParallax();
    };

    xValue.current = 0;
    yValue.current = 0;
    applyParallax();

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  useEffect(() => {
    const t = setInterval(() => setCountdown(getCountdown()), 1000);
    return () => clearInterval(t);
  }, []);

  const editorialRef = useRef<HTMLDivElement | null>(null);
  const [editorialVisible, setEditorialVisible] = useState(false);

  useEffect(() => {
    const el = editorialRef.current;
    if (!el) return;

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setEditorialVisible(true);
          io.disconnect(); // solo una vez
        }
      },
      { threshold: 0.25 }
    );

    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section className="home">
      <div className="home-hero">
        <div className="vignette"></div>

        {IMAGES.map((obj, idx) => (
          <img
            key={idx}
            ref={el => { parallaxRefs.current[idx] = el }}
            src={obj.src}
            data-speedx={obj.speedx}
            data-speedy={obj.speedy}
            data-distance={obj.distance}
            data-scale={obj.scale}
            className={`parallax idx-${idx}`}
            alt=""
          />
        ))}

        <div
          className="text"
          data-speedx="0"
          data-speedy="0"
          data-distance="0"
          ref={el => { parallaxRefs.current[IMAGES.length] = el }}
        >
          <h2>congreso</h2>
          <h1>
            <span className="title-main">proxy</span>
            <span className="title-year">{year + 1}</span>
          </h1>
        </div>

        <div className="home-ui">
          <div className="home-stack">
            <div className="countdown">
              <div className="cd-item">
                <div className="cd-num">{countdown.days}</div>
                <div className="cd-label">días</div>
              </div>

              <span className="cd-sep">:</span>

              <div className="cd-item">
                <div className="cd-num">{pad2(countdown.hours)}</div>
                <div className="cd-label">horas</div>
              </div>

              <span className="cd-sep">:</span>

              <div className="cd-item">
                <div className="cd-num">{pad2(countdown.minutes)}</div>
                <div className="cd-label">minutos</div>
              </div>

              <span className="cd-sep">:</span>

              <div className="cd-item">
                <div className="cd-num">{pad2(countdown.seconds)}</div>
                <div className="cd-label">segundos</div>
              </div>
            </div>

            <div className="home-stats">
              <div className="stat">
                <div className="stat-main">26 Octubre</div>
                <div className="stat-main">2026</div>
              </div>

              <div className="stat-divider" />

              <div className="stat">
                <div className="stat-main">Talleres &</div>
                <div className="stat-main">conferencias únicas</div>
              </div>

              <div className="stat-divider" />

              <div className="stat">
                <div className="stat-main">Hermosillo,</div>
                <div className="stat-main">Sonora</div>
              </div>
            </div>

            <div className="cta">
              <RetroButton>REGISTRARSE</RetroButton>
            </div>
          </div>
        </div>
      </div>

      <div className="home-spacer">
        <div className="home-sponsors">
          <h3 className="home-sponsors__title">Patrocinadores</h3>
          <SponsorsMarquee sponsors={SPONSORS} speedSeconds={30} />
        </div>

        <div
          ref={editorialRef}
          className={`home-editorial ${editorialVisible ? "is-visible" : ""}`}
        >
          <div className="home-editorial__inner">
            <p className="home-editorial__eyebrow">CONGRESO PROXY</p>

            <h2 className="home-editorial__title">
              La tecnología se aprende mejor cuando se vive.
            </h2>

            <p className="home-editorial__lead">
              PROXY nace para acercar a los estudiantes al entorno profesional, crear diálogo
              entre la academia y la industria, y mostrar cómo el conocimiento se transforma
              en impacto real.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Home;
