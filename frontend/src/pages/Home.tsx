import "./Home.css";
import { useEffect, useMemo, useRef, useState, useCallback } from "react";

import SponsorsMarquee from "../components/SponsorsMarquee";
import Countdown, { getCountdown, type CountdownValue } from "../components/Countdown";

import { HOME_PARALLAX as IMAGES } from "../data/homeParallax.data";
import { SPONSORS } from "../data/sponsors.data";
import { EVENT_DATE } from "../config/event";

import proxyDeerImg from "../assets/img/proxy_deer_5.png";
import bgMobile from "../assets/img/background_mobile.png";

const useMediaQuery = (query: string) => {
  const [matches, setMatches] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia(query).matches;
  });

  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = () => setMatches(mq.matches);

    setMatches(mq.matches);

    if (mq.addEventListener) mq.addEventListener("change", onChange);
    else mq.addListener(onChange);

    return () => {
      if (mq.removeEventListener) mq.removeEventListener("change", onChange);
      else mq.removeListener(onChange);
    };
  }, [query]);

  return matches;
};

const Home = () => {
  const year = new Date().getFullYear();

  const heroRef = useRef<HTMLDivElement | null>(null);
  const [heroInView, setHeroInView] = useState(true);

  const isMobileLike = useMediaQuery("(max-width: 1024px)");
  const prefersReduceMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const finePointer = useMediaQuery("(pointer: fine)");

  const [countdown, setCountdown] = useState<CountdownValue>(() => getCountdown(EVENT_DATE));
  const [loadedCount, setLoadedCount] = useState(0);
  const loadedImages = useRef<Set<number>>(new Set());

  const isReady = loadedCount >= IMAGES.length;

  const handleImageLoaded = useCallback((idx: number) => {
    if (loadedImages.current.has(idx)) return;

    loadedImages.current.add(idx);
    setLoadedCount(prev => prev + 1);
  }, []);

  const parallaxRefs = useRef<(HTMLElement | null)[]>([]);
  const xTarget = useRef(0);
  const yTarget = useRef(0);

  useEffect(() => {
    const el = heroRef.current;
    if (!el) return;

    const io = new IntersectionObserver(
      ([entry]) => setHeroInView(entry.isIntersecting),
      { threshold: 0.15 }
    );

    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (isMobileLike || prefersReduceMotion || !finePointer) return;

    let raf = 0;
    let running = true;

    let curX = 0;
    let curY = 0;

    const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

    const items = parallaxRefs.current
      .map((el) => {
        if (!el) return null;
        const sx = Number(el.dataset.speedx ?? 1);
        const sy = Number(el.dataset.speedy ?? 1);
        const sc = Number(el.dataset.scale ?? 1);
        return { el, sx, sy, sc };
      })
      .filter(Boolean) as { el: HTMLElement; sx: number; sy: number; sc: number }[];

    const onPointerMove = (e: PointerEvent) => {
      if (!heroInView) return;

      xTarget.current = clamp(e.clientX - window.innerWidth / 2, -250, 250);
      yTarget.current = clamp(e.clientY - window.innerHeight / 2, -180, 180);
    };

    const tick = () => {
      if (!running) return;

      if (heroInView) {
        curX += (xTarget.current - curX) * 0.12;
        curY += (yTarget.current - curY) * 0.12;

        for (const it of items) {
          it.el.style.transform = `
            translateX(calc(-50% + ${curX * it.sx}px))
            translateY(calc(-50% + ${curY * it.sy}px))
            scale(${it.sc})
          `;
        }
      }

      raf = requestAnimationFrame(tick);
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    raf = requestAnimationFrame(tick);

    return () => {
      running = false;
      window.removeEventListener("pointermove", onPointerMove);
      cancelAnimationFrame(raf);
    };
  }, [heroInView, isMobileLike, prefersReduceMotion, finePointer]);

  useEffect(() => {
    if (!heroInView) return;

    let t: number | undefined;

    const start = () => {
      setCountdown(getCountdown(EVENT_DATE));
      t = window.setInterval(() => setCountdown(getCountdown(EVENT_DATE)), 1000);
    };

    const stop = () => {
      if (t) window.clearInterval(t);
      t = undefined;
    };

    const onVis = () => {
      if (document.hidden) stop();
      else start();
    };

    document.addEventListener("visibilitychange", onVis);
    start();

    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [heroInView]);

  useEffect(() => {
    const metas = document.querySelectorAll(".hero-meta");

    const onScroll = () => {
      if (window.scrollY > 40) metas.forEach((el) => el.classList.add("is-hidden"));
      else metas.forEach((el) => el.classList.remove("is-hidden"));
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const layerCount = useMemo(() => (isMobileLike ? 0 : IMAGES.length), [isMobileLike]);

  return (
    <div className="home">
      <div className={`home-hero ${isReady ? 'is-ready' : 'is-loading'}`}>
        {isMobileLike && (
          <img
            src={bgMobile}
            className="home-bg-mobile"
            alt=""
            decoding="async"
          />
        )}

        <div className="vignette" />

        {!isReady && (
          <div className="home-loader">
            <span>Cargando PROXY...</span>
          </div>
        )}

        {!prefersReduceMotion && (
          <div className="shootingStars" aria-hidden="true">
            <span className="shootingStar s1" />
            <span className="shootingStar s2" />
            <span className="shootingStar s3" />
            <span className="shootingStar s4" />
          </div>
        )}

        {!isMobileLike &&
          IMAGES.map((obj, idx) => (
            <img
              key={idx}
              ref={(el) => {
                parallaxRefs.current[idx] = el;
              }}
              src={obj.src}
              data-speedx={obj.speedx}
              data-speedy={obj.speedy}
              data-scale={obj.scale}
              className={`parallax idx-${idx}`}
              alt=""
              decoding="async"
              draggable={false}
              onLoad={() => handleImageLoaded(idx)}
              onError={() => handleImageLoaded(idx)}
            />
          ))}

        <div className="text">
          <h2>congreso</h2>
          <h1>
            <span className="title-main">proxy</span>
            <span className="title-year">{year}</span>
          </h1>

          {isMobileLike && (
            <div className="mobileCountdown" aria-label="Cuenta regresiva">
              <Countdown
                variant="mobile"
                countdown={countdown}
                title="TIEMPO RESTANTE"
                ctaHref="#reservaciones"
                ctaLabel="REGISTRARSE"
              />
            </div>
          )}
        </div>

        {!isMobileLike && (
          <div
            className="deerWrap parallax"
            data-speedx="0.06"
            data-speedy="0.08"
            data-scale="1"
            ref={(el) => {
              parallaxRefs.current[layerCount] = el;
            }}
          >
            <img
              src={proxyDeerImg}
              className="proxy-deer"
              alt="Mascota del Congreso Proxy"
              decoding="async"
              draggable={false}
            />

            <div className="deerBoardUI">
              <Countdown
                variant="board"
                countdown={countdown}
                title="TIEMPO RESTANTE"
                ctaHref="#registro"
                ctaLabel="REGISTRARSE"
              />
            </div>
          </div>
        )}

        <div className="hero-meta hero-meta--left">26 OCT 2026</div>
        <div className="hero-meta hero-meta--right">Hermosillo, Sonora</div>
      </div>

      <div className="home-spacer">
        <div className="home-sponsors">
          <h3 className="home-sponsors__title">Patrocinadores</h3>
          <SponsorsMarquee sponsors={SPONSORS} speedSeconds={30} />
        </div>

        <div className="home-editorial is-visible">
          <div className="home-editorial__inner">
            <p className="home-editorial__eyebrow">CONGRESO PROXY</p>

            <h2 className="home-editorial__title">
              Crea, conecta y conquista.
            </h2>

            <p className="home-editorial__lead">
              PROXY nace para acercar a los estudiantes al entorno profesional,
              crear diálogo entre la academia y la industria, y mostrar cómo el
              conocimiento se transforma en impacto real.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home;
