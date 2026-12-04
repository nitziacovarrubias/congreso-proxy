import { useEffect, useRef } from "react";
import "./AboutVideo.css";

import FluidBg from "../FluidBg";

import { PiPlayFill } from "react-icons/pi";
import { HiSpeakerXMark } from "react-icons/hi2";

type AboutVideoProps = {
    poster: string;
};

type FluidAPI = {
    setMouse: (x01: number, y01: number) => void;
    setHover: (v: number) => void;
} | null;

const AboutVideo = ({ poster }: AboutVideoProps) => {
    const panelRef = useRef<HTMLDivElement | null>(null);
    const revealRef = useRef<HTMLDivElement | null>(null);
    const maskRef = useRef<HTMLDivElement | null>(null);

    const fluidApi = useRef<FluidAPI>(null);
    const idleTimer = useRef<number | null>(null);

    useEffect(() => {
        const panel = panelRef.current;
        const mask = maskRef.current;

        if (!panel || !mask) return;

        const reduce =
            window.matchMedia?.("(prefers-reduced-motion: reduce)")
                ?.matches ?? false;

        const isMobile =
            window.matchMedia?.("(max-width: 980px)")
                ?.matches ?? false;

        let done = false;

        const reveal = () => {
            if (done) return;

            done = true;
            mask.classList.add("is-revealed");
        };

        if (reduce || isMobile) {
            reveal();
            return;
        }

        const target = revealRef.current ?? panel;

        const io = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    reveal();
                    cleanup();
                }
            },
            {
                threshold: 0.01,
                rootMargin: "-10% 0px -30% 0px"
            }
        );

        const check = () => {
            if (done) return;

            const r = target.getBoundingClientRect();
            const vh =
                window.innerHeight ||
                document.documentElement.clientHeight;

            if (r.top < vh * 0.75) {
                reveal();
                cleanup();
            }
        };

        const onScroll = () => check();
        const onResize = () => check();

        let frameId = 0;

        const cleanup = () => {
            io.disconnect();
            window.removeEventListener("scroll", onScroll);
            window.removeEventListener("resize", onResize);
            cancelAnimationFrame(frameId);
        };

        io.observe(target);

        window.addEventListener("scroll", onScroll, {
            passive: true
        });

        window.addEventListener("resize", onResize);

        frameId = requestAnimationFrame(check);

        return cleanup;
    }, []);

    const onPointerMove = (
        e: React.PointerEvent<HTMLDivElement>
    ) => {
        const el = panelRef.current;

        if (!el) return;

        const r = el.getBoundingClientRect();

        const x01 = (e.clientX - r.left) / r.width;
        const y01 = 1 - (e.clientY - r.top) / r.height;

        const x = Math.max(0, Math.min(1, x01));
        const y = Math.max(0, Math.min(1, y01));

        fluidApi.current?.setMouse(x, y);
        fluidApi.current?.setHover(1);

        if (idleTimer.current) {
            window.clearTimeout(idleTimer.current);
        }

        idleTimer.current = window.setTimeout(() => {
            fluidApi.current?.setHover(0);
            idleTimer.current = null;
        }, 180);
    };

    const onPointerLeave = () => {
        if (idleTimer.current) {
            window.clearTimeout(idleTimer.current);
            idleTimer.current = null;
        }

        fluidApi.current?.setHover(0);
    };

    useEffect(() => {
        return () => {
            if (idleTimer.current) {
                window.clearTimeout(idleTimer.current);
            }
        };
    }, []);

    return (
        <aside
            className="aboutVideo"
            aria-label="Imagen del congreso"
        >
            <div
                ref={revealRef}
                className="about__revealSentinel"
            />

            <div
                ref={panelRef}
                className="about__media"
                onPointerMove={onPointerMove}
                onPointerLeave={onPointerLeave}
            >
                <FluidBg
                    className="about__fluid"
                    onPointer={(api) => {
                        fluidApi.current = api;
                    }}
                />

                <div className="about__content">
                    <div className="about__videoStage">
                        <div
                            ref={maskRef}
                            className="about__videoMask"
                        >
                            <img
                                className="about__video"
                                src={poster}
                                alt="Congreso PROXY 2026"
                                loading="lazy"
                                decoding="async"
                            />
                        </div>
                    </div>

                    <div className="about__controls">
                        <button
                            type="button"
                            className="about__iconBtn"
                            aria-label="Reproducción no disponible"
                            disabled
                        >
                            <PiPlayFill />
                        </button>

                        <button
                            type="button"
                            className="about__iconBtn"
                            aria-label="Sonido no disponible"
                            disabled
                        >
                            <HiSpeakerXMark />
                        </button>
                    </div>
                </div>
            </div>
        </aside>
    );
};

export default AboutVideo;