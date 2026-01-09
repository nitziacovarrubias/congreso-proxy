import './Home.css'
import { useRef, useEffect, useState } from 'react'
import RetroButton from '../components/RetroButton.tsx';
import SponsorsMarquee from '../components/SponsorsMarquee.tsx';
import { HOME_PARALLAX as IMAGES } from '../data/homeParallax.data';
import { SPONSORS } from '../data/sponsors.data';
import { EVENT_DATE } from '../config/event.ts';
import proxyDeerImg from '../assets/img/proxy_deer_5.png';
import bgMobile from '../assets/img/background_mobile.png';

type Countdown = { days: number; hours: number; minutes: number; seconds: number };

const pad2 = (n: number) => String(n).padStart(2, '0');

const getCountdown = (): Countdown => {
  const now = new Date().getTime();
  const diff = Math.max(0, EVENT_DATE.getTime() - now);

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

        // const speedx = 0;
        // const speedy = 0;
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

  useEffect(() => {
    const metas = document.querySelectorAll('.hero-meta');

    const onScroll = () => {
      if (window.scrollY > 40) {
        metas.forEach(el => el.classList.add('is-hidden'));
      } else {
        metas.forEach(el => el.classList.remove('is-hidden'));
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);


  return (
    <main className="home">
      <div className="home-hero">
        {/* Background mobile (solo se ve en tablets/cel) */}
        <img
          src={bgMobile}
          className="home-bg-mobile"
          alt=""
        />

        <div className="vignette"></div>

        {/* Shooting stars (subtle) */}
        <div className="shootingStars" aria-hidden="true">
          <span className="shootingStar s1" />
          <span className="shootingStar s2" />
          <span className="shootingStar s3" />
          <span className="shootingStar s4" />
        </div>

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
            <span className="title-year">{year}</span>
          </h1>

          {/* Countdown simple (solo mobile) */}
          <div className="mobileCountdown" aria-label="Cuenta regresiva">
            <div className="mc-title">TIEMPO RESTANTE</div>

            <div className="mc-row">
              <div className="mc-item">
                <div className="mc-num">{countdown.days}</div>
                <div className="mc-label">días</div>
              </div>

              <span className="mc-sep">:</span>

              <div className="mc-item">
                <div className="mc-num">{pad2(countdown.hours)}</div>
                <div className="mc-label">horas</div>
              </div>

              <span className="mc-sep">:</span>

              <div className="mc-item">
                <div className="mc-num">{pad2(countdown.minutes)}</div>
                <div className="mc-label">minutos</div>
              </div>

              <span className="mc-sep">:</span>

              <div className="mc-item">
                <div className="mc-num">{pad2(countdown.seconds)}</div>
                <div className="mc-label">segundos</div>
              </div>
            </div>

            <a className="mc-cta" href="#reservaciones">REGISTRARSE</a>
          </div>

        </div>

        <div
          className="deerWrap parallax"
          data-speedx="0.06"
          data-speedy="0.08"
          data-scale="1"
          ref={el => { parallaxRefs.current[IMAGES.length + 1] = el }}
        >
          <img
            src={proxyDeerImg}
            className="proxy-deer"
            alt="Mascota del Congreso Proxy"
          />

          {/* Overlay dentro del letrero */}
          <div className="deerBoardUI">
            <div className="board-eyebrow">TIEMPO RESTANTE</div>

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

            <a href="#registro" className="board-cta">
              REGISTRARSE
            </a>
          </div>
        </div>
        <div className="hero-meta hero-meta--left">
          26 OCT 2026
        </div>

        <div className="hero-meta hero-meta--right">
          Hermosillo, Sonora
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
              {/* La tecnología se aprende mejor cuando se vive. */}
              Crea, conecta y conquista.
            </h2>

            <p className="home-editorial__lead">
              PROXY nace para acercar a los estudiantes al entorno profesional, crear diálogo
              entre la academia y la industria, y mostrar cómo el conocimiento se transforma
              en impacto real.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}

export default Home;
