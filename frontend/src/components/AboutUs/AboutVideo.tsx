import { useEffect, useRef, useState } from "react";
import "./AboutVideo.css";

import FluidBg from "../FluidBg";

import { PiPlayFill, PiPauseFill } from "react-icons/pi";
import { HiSpeakerXMark, HiSpeakerWave } from "react-icons/hi2";

type AboutVideoProps = {
    src: string;
    poster?: string;
};

type FluidAPI = {
    setMouse: (x01: number, y01: number) => void;
    setHover: (v: number) => void;
} | null;

const AboutVideo = ({ src, poster }: AboutVideoProps) => {
    const videoRef = useRef<HTMLVideoElement | null>(null);
    const panelRef = useRef<HTMLDivElement | null>(null);
    const revealRef = useRef<HTMLDivElement | null>(null);
    const maskRef = useRef<HTMLDivElement | null>(null);

    const fluidApi = useRef<FluidAPI>(null);

    const [isPlaying, setIsPlaying] = useState(false);
    const [isMuted, setIsMuted] = useState(true);

    useEffect(() => {
        const v = videoRef.current;
        if (!v) return;

        v.muted = true;
        v.loop = true;
        v.playsInline = true;

        v.pause();
        setIsPlaying(false);
        setIsMuted(true);
    }, []);

    const togglePlay = async () => {
        const v = videoRef.current;
        if (!v) return;

        if (v.paused) {
            try {
                await v.play();
                setIsPlaying(true);
            } catch {
                setIsPlaying(false);
            }
        } else {
            v.pause();
            setIsPlaying(false);
        }
    };

    const toggleMute = () => {
        const v = videoRef.current;
        if (!v) return;

        v.muted = !v.muted;
        setIsMuted(v.muted);
    };

    useEffect(() => {
        const panel = panelRef.current;
        const mask = maskRef.current;
        const video = videoRef.current;
        if (!panel || !mask || !video) return;

        const reduce =
            window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
        const isMobile =
            window.matchMedia?.("(max-width: 980px)")?.matches ?? false;

        let done = false;

        const startVideoSynced = () => {
            video.currentTime = 0;
            video.play()
                .then(() => setIsPlaying(true))
                .catch(() => setIsPlaying(false));
        };

        const reveal = () => {
            if (done) return;
            done = true;

            mask.classList.add("is-revealed");
            startVideoSynced();
        };

        if (reduce || isMobile) {
            mask.classList.add("is-revealed");
            startVideoSynced();
            return;
        }

        const target = revealRef.current ?? panel;

        const io = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    reveal();
                    io.disconnect();
                }
            },
            { threshold: 0.01, rootMargin: "-10% 0px -30% 0px" }
        );

        io.observe(target);

        const check = () => {
            if (done) return;
            const r = (target as HTMLElement).getBoundingClientRect();
            const vh = window.innerHeight || document.documentElement.clientHeight;
            if (r.top < vh * 0.75) {
                reveal();
                cleanup();
            }
        };

        const onScroll = () => check();
        const onResize = () => check();

        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", onResize);
        requestAnimationFrame(check);

        const cleanup = () => {
            io.disconnect();
            window.removeEventListener("scroll", onScroll);
            window.removeEventListener("resize", onResize);
        };

        return cleanup;
    }, []);

    const idleTimer = useRef<number | null>(null);

    const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
        const el = panelRef.current;
        if (!el) return;

        const r = el.getBoundingClientRect();
        const x01 = (e.clientX - r.left) / r.width;
        const y01 = 1 - (e.clientY - r.top) / r.height;

        const x = Math.max(0, Math.min(1, x01));
        const y = Math.max(0, Math.min(1, y01));

        fluidApi.current?.setMouse(x, y);
        fluidApi.current?.setHover(1);

        if (idleTimer.current) window.clearTimeout(idleTimer.current);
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
            if (idleTimer.current) window.clearTimeout(idleTimer.current);
        };
    }, []);

    return (
        <aside className="aboutVideo" aria-label="Video del congreso">
            <div ref={revealRef} className="about__revealSentinel" />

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
                        <div ref={maskRef} className="about__videoMask">
                            <video
                                ref={videoRef}
                                className="about__video"
                                src={src}
                                poster={poster}
                                muted
                                loop
                                playsInline
                                preload="metadata"
                            />
                        </div>
                    </div>

                    <div className="about__controls">
                        <button
                            type="button"
                            className="about__iconBtn"
                            onClick={togglePlay}
                            aria-label={isPlaying ? "Pausar video" : "Reanudar video"}
                        >
                            {isPlaying ? <PiPauseFill /> : <PiPlayFill />}
                        </button>

                        <button
                            type="button"
                            className="about__iconBtn"
                            onClick={toggleMute}
                            aria-label={isMuted ? "Activar sonido" : "Silenciar"}
                        >
                            {isMuted ? <HiSpeakerXMark /> : <HiSpeakerWave />}
                        </button>
                    </div>
                </div>
            </div>
        </aside>
    );
};

export default AboutVideo;
