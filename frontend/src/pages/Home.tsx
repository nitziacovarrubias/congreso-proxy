import "./Home.css";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";

import SponsorsMarquee from "../components/SponsorsMarquee";
import Countdown, {
  getCountdown,
  type CountdownValue,
} from "../components/Countdown";

import { HOME_PARALLAX as IMAGES } from "../data/homeParallax.data";
import { SPONSORS } from "../data/sponsors.data";
import { EVENT_DATE } from "../config/event";

import proxyDeerImg from "../assets/img/proxy_robot.webp";
import bgMobile from "../assets/img/background_mobile.png";

/*
 * Resolución virtual del Hero de escritorio.
 *
 * Todo el parallax se diseña tomando esta resolución como referencia.
 * Después escalamos la composición COMPLETA.
 *
 * Esto evita que:
 * - el título escale por vw
 * - el robot escale por vh
 * - el contador escale por otra fórmula distinta
 *
 * y terminen perdiendo sus proporciones.
 */
const DESKTOP_SCENE_WIDTH = 1600;
const DESKTOP_SCENE_HEIGHT = 800;

type SceneMetrics = {
  scale: number;
  offsetY: number;
};

const useMediaQuery = (query: string) => {
  const [matches, setMatches] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia(query).matches;
  });

  useEffect(() => {
    const mq = window.matchMedia(query);

    const onChange = () => {
      setMatches(mq.matches);
    };

    setMatches(mq.matches);

    if (mq.addEventListener) {
      mq.addEventListener("change", onChange);
    } else {
      mq.addListener(onChange);
    }

    return () => {
      if (mq.removeEventListener) {
        mq.removeEventListener("change", onChange);
      } else {
        mq.removeListener(onChange);
      }
    };
  }, [query]);

  return matches;
};

const Home = () => {
  const year = new Date().getFullYear();

  const heroRef = useRef<HTMLDivElement | null>(null);

  const [heroInView, setHeroInView] = useState(true);

  const isMobileLike = useMediaQuery("(max-width: 1024px)");
  const prefersReduceMotion = useMediaQuery(
    "(prefers-reduced-motion: reduce)",
  );
  const finePointer = useMediaQuery("(pointer: fine)");

  /*
   * ---------------------------------------------------------------
   * COUNTDOWN
   * ---------------------------------------------------------------
   */
  const [countdown, setCountdown] = useState<CountdownValue>(() =>
    getCountdown(EVENT_DATE),
  );

  /*
   * ---------------------------------------------------------------
   * CARGA DE IMÁGENES
   * ---------------------------------------------------------------
   */
  const [loadedCount, setLoadedCount] = useState(0);
  const [mobileBgReady, setMobileBgReady] = useState(false);

  const loadedImages = useRef<Set<number>>(new Set());

  const handleImageLoaded = useCallback((idx: number) => {
    if (loadedImages.current.has(idx)) return;

    loadedImages.current.add(idx);

    setLoadedCount((prev) => prev + 1);
  }, []);

  /*
   * En móvil no cargamos las capas del parallax.
   * Por eso no debemos esperar IMAGES.length.
   */
  const isReady = isMobileLike
    ? mobileBgReady
    : loadedCount >= IMAGES.length;

  /*
   * ---------------------------------------------------------------
   * ESCALA GLOBAL DEL HERO DE ESCRITORIO
   * ---------------------------------------------------------------
   *
   * El Hero desktop funciona como un canvas de 1600x800.
   *
   * Usamos una escala tipo "cover".
   *
   * Resultado:
   *
   * 1600x720
   * 1536x730
   * 1920x919
   * 1920x1080
   * etc.
   *
   * mantienen la MISMA composición.
   */
  const [sceneMetrics, setSceneMetrics] = useState<SceneMetrics>({
    scale: 1,
    offsetY: 0,
  });

  useEffect(() => {
    if (isMobileLike) return;

    const hero = heroRef.current;
    if (!hero) return;

    let raf = 0;

    const updateScene = () => {
      cancelAnimationFrame(raf);

      raf = requestAnimationFrame(() => {
        const rect = hero.getBoundingClientRect();

        if (rect.width <= 0 || rect.height <= 0) return;

        const scaleX = rect.width / DESKTOP_SCENE_WIDTH;
        const scaleY = rect.height / DESKTOP_SCENE_HEIGHT;

        /*
         * COVER:
         *
         * preferimos recortar ligeramente paisaje sobrante
         * antes que hacer pequeño el título/robot.
         */
        const scale = Math.max(scaleX, scaleY);

        /*
         * En pantallas extremadamente panorámicas el canvas
         * pierde un poco de área vertical.
         *
         * Movemos ligeramente la composición hacia abajo,
         * protegiendo el título y dejando que se recorte antes
         * la parte inferior del robot.
         */
        const aspectRatio = rect.width / rect.height;

        const offsetY =
          aspectRatio > 2
            ? Math.min((aspectRatio - 2) * 55, 30)
            : 0;

        setSceneMetrics((previous) => {
          const sameScale =
            Math.abs(previous.scale - scale) < 0.001;

          const sameOffset =
            Math.abs(previous.offsetY - offsetY) < 0.1;

          if (sameScale && sameOffset) {
            return previous;
          }

          return {
            scale,
            offsetY,
          };
        });
      });
    };

    updateScene();

    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(updateScene)
        : null;

    resizeObserver?.observe(hero);

    window.addEventListener("resize", updateScene);

    return () => {
      cancelAnimationFrame(raf);

      resizeObserver?.disconnect();

      window.removeEventListener(
        "resize",
        updateScene,
      );
    };
  }, [isMobileLike]);

  const sceneStyle = {
    "--scene-scale": sceneMetrics.scale,
    "--scene-offset-y": `${sceneMetrics.offsetY}px`,
  } as CSSProperties;

  /*
   * ---------------------------------------------------------------
   * INTERSECTION OBSERVER
   * ---------------------------------------------------------------
   */
  useEffect(() => {
    const hero = heroRef.current;
    if (!hero) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setHeroInView(entry.isIntersecting);
      },
      {
        threshold: 0.15,
      },
    );

    observer.observe(hero);

    return () => {
      observer.disconnect();
    };
  }, []);

  /*
   * ---------------------------------------------------------------
   * PARALLAX
   * ---------------------------------------------------------------
   */
  const parallaxRefs = useRef<(HTMLElement | null)[]>([]);

  const xTarget = useRef(0);
  const yTarget = useRef(0);

  useEffect(() => {
    if (
      isMobileLike ||
      prefersReduceMotion ||
      !finePointer
    ) {
      return;
    }

    const hero = heroRef.current;
    if (!hero) return;

    let raf = 0;
    let running = true;

    let currentX = 0;
    let currentY = 0;

    const clamp = (
      value: number,
      min: number,
      max: number,
    ) => Math.max(min, Math.min(max, value));

    const items = parallaxRefs.current
      .map((element) => {
        if (!element) return null;

        const speedX = Number(
          element.dataset.speedx ?? 1,
        );

        const speedY = Number(
          element.dataset.speedy ?? 1,
        );

        const scale = Number(
          element.dataset.scale ?? 1,
        );

        return {
          element,
          speedX,
          speedY,
          scale,
        };
      })
      .filter(Boolean) as {
      element: HTMLElement;
      speedX: number;
      speedY: number;
      scale: number;
    }[];

    const onPointerMove = (event: PointerEvent) => {
      if (!heroInView) return;

      const rect = hero.getBoundingClientRect();

      /*
       * Movimiento normalizado de -1 a 1.
       *
       * Ya no depende directamente del tamaño físico
       * de la pantalla.
       */
      const normalizedX =
        (event.clientX -
          (rect.left + rect.width / 2)) /
        (rect.width / 2);

      const normalizedY =
        (event.clientY -
          (rect.top + rect.height / 2)) /
        (rect.height / 2);

      xTarget.current =
        clamp(normalizedX, -1, 1) * 115;

      yTarget.current =
        clamp(normalizedY, -1, 1) * 80;
    };

    const resetPointer = () => {
      xTarget.current = 0;
      yTarget.current = 0;
    };

    const tick = () => {
      if (!running) return;

      if (heroInView) {
        currentX +=
          (xTarget.current - currentX) * 0.1;

        currentY +=
          (yTarget.current - currentY) * 0.1;

        for (const item of items) {
          item.element.style.transform = `
            translateX(
              calc(-50% + ${
                currentX * item.speedX
              }px)
            )
            translateY(
              calc(-50% + ${
                currentY * item.speedY
              }px)
            )
            scale(${item.scale})
          `;
        }
      }

      raf = requestAnimationFrame(tick);
    };

  document.addEventListener(
    "pointermove",
    onPointerMove,
    {
      passive: true,
      capture: true,
    },
  );

  document.addEventListener(
    "pointerleave",
    resetPointer,
    {
      passive: true,
      capture: true,
    },
  );

  raf = requestAnimationFrame(tick);

  return () => {
    running = false;

    document.removeEventListener(
      "pointermove",
      onPointerMove,
      true,
    );

    document.removeEventListener(
      "pointerleave",
      resetPointer,
      true,
    );

    cancelAnimationFrame(raf);
  };
  }, [
    heroInView,
    isMobileLike,
    prefersReduceMotion,
    finePointer,
  ]);

  /*
   * ---------------------------------------------------------------
   * COUNTDOWN TIMER
   * ---------------------------------------------------------------
   */
  useEffect(() => {
    if (!heroInView) return;

    let timer: number | undefined;

    const stop = () => {
      if (timer !== undefined) {
        window.clearInterval(timer);
      }

      timer = undefined;
    };

    const start = () => {
      stop();

      setCountdown(getCountdown(EVENT_DATE));

      timer = window.setInterval(() => {
        setCountdown(getCountdown(EVENT_DATE));
      }, 1000);
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        stop();
      } else {
        start();
      }
    };

    document.addEventListener(
      "visibilitychange",
      onVisibilityChange,
    );

    start();

    return () => {
      stop();

      document.removeEventListener(
        "visibilitychange",
        onVisibilityChange,
      );
    };
  }, [heroInView]);

  /*
   * ---------------------------------------------------------------
   * METADATA INFERIOR
   * ---------------------------------------------------------------
   */
  useEffect(() => {
    const hero = heroRef.current;
    if (!hero) return;

    const metas =
      hero.querySelectorAll(".hero-meta");

    const onScroll = () => {
      const hidden = window.scrollY > 40;

      metas.forEach((element) => {
        element.classList.toggle(
          "is-hidden",
          hidden,
        );
      });
    };

    window.addEventListener("scroll", onScroll, {
      passive: true,
    });

    onScroll();

    return () => {
      window.removeEventListener(
        "scroll",
        onScroll,
      );
    };
  }, []);

  return (
    <div className="home">
      <div
        ref={heroRef}
        className={`home-hero ${
          isReady ? "is-ready" : "is-loading"
        }`}
      >
        {/* =====================================================
            MOBILE
            ===================================================== */}

        {isMobileLike && (
          <img
            src={bgMobile}
            className="home-bg-mobile"
            alt=""
            decoding="async"
            draggable={false}
            onLoad={() => setMobileBgReady(true)}
            onError={() => setMobileBgReady(true)}
          />
        )}

        {/* =====================================================
            LOADER
            ===================================================== */}

        {!isReady && (
          <div className="home-loader">
            <span>Cargando PROXY...</span>
          </div>
        )}

        {/* =====================================================
            ESTRELLAS
            ===================================================== */}

        {!prefersReduceMotion && (
          <div
            className="shootingStars"
            aria-hidden="true"
          >
            <span className="shootingStar s1" />
            <span className="shootingStar s2" />
            <span className="shootingStar s3" />
            <span className="shootingStar s4" />
          </div>
        )}

        {/* =====================================================
            ESCENA DESKTOP
            ===================================================== */}

        {!isMobileLike && (
          <div
            className="desktopSceneStage"
            style={sceneStyle}
            aria-hidden="true"
          >
            {IMAGES.map((obj, idx) => (
              <img
                key={idx}
                ref={(element) => {
                  parallaxRefs.current[idx] =
                    element;
                }}
                src={obj.src}
                data-speedx={obj.speedx}
                data-speedy={obj.speedy}
                data-scale={obj.scale}
                style={
                  {
                    "--layer-scale": obj.scale,
                  } as CSSProperties
                }
                className={`parallax idx-${idx}`}
                alt=""
                decoding="async"
                draggable={false}
                onLoad={() =>
                  handleImageLoaded(idx)
                }
                onError={() =>
                  handleImageLoaded(idx)
                }
              />
            ))}

            <div className="heroTitleText desktopTitle">
              <h1>
                <span className="title-congreso">
                  congreso
                </span>

                <span className="title-main">
                  proxy
                </span>

                <span className="title-year">
                  {year}
                </span>
              </h1>
            </div>

            <div
              className="deerWrap parallax"
              data-speedx="0.06"
              data-speedy="0.08"
              data-scale="1"
              style={
                {
                  "--layer-scale": 1,
                } as CSSProperties
              }
              ref={(element) => {
                parallaxRefs.current[
                  IMAGES.length
                ] = element;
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
                  ctaHref="/registro"
                  ctaLabel="REGISTRARSE"
                />
              </div>
            </div>
          </div>
        )}

        {/* =====================================================
            CONTENIDO MOBILE
            ===================================================== */}

        {isMobileLike && (
          <div className="mobileHeroContent">
            <div className="heroTitleText mobileTitle">
              <h1>
                <span className="title-congreso">
                  congreso
                </span>

                <span className="title-main">
                  proxy
                </span>

                <span className="title-year">
                  {year}
                </span>
              </h1>
            </div>

            <div
              className="mobileCountdown"
              aria-label="Cuenta regresiva"
            >
              <Countdown
                variant="mobile"
                countdown={countdown}
                title="TIEMPO RESTANTE"
                ctaHref="/registro"
                ctaLabel="REGISTRARSE"
              />
            </div>
          </div>
        )}

        <div className="vignette" />

        <div className="hero-meta hero-meta--left">
          26 OCT 2026
        </div>

        <div className="hero-meta hero-meta--right">
          Hermosillo, Sonora
        </div>
      </div>

      {/* =======================================================
          CONTENIDO POST-HERO
          ======================================================= */}

      <div className="home-spacer">
        <div className="home-sponsors">
          <h3 className="home-sponsors__title">
            Patrocinadores
          </h3>

          <SponsorsMarquee
            sponsors={SPONSORS}
            speedSeconds={30}
          />
        </div>

        <div className="home-editorial is-visible">
          <div className="home-editorial__inner">
            <p className="home-editorial__eyebrow">
              CONGRESO PROXY
            </p>

            <h2 className="home-editorial__title">
              Crea, conecta y conquista.
            </h2>

            <p className="home-editorial__lead">
              PROXY nace para acercar a los
              estudiantes al entorno profesional,
              crear diálogo entre la academia y la
              industria, y mostrar cómo el
              conocimiento se transforma en impacto
              real.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home;