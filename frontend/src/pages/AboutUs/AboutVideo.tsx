import { useEffect, useRef, useState } from "react";
import "./AboutVideo.css";

type AboutVideoProps = {
    src: string;
    poster?: string;
};

const AboutVideo = ({ src, poster }: AboutVideoProps) => {
    const videoRef = useRef<HTMLVideoElement | null>(null);
    const panelRef = useRef<HTMLDivElement | null>(null);

    const [isPlaying, setIsPlaying] = useState(true);
    const [isMuted, setIsMuted] = useState(true);

    /* ===============================
       Autoplay consistente al cargar
    =============================== */
    useEffect(() => {
        const v = videoRef.current;
        if (!v) return;

        v.muted = true;
        v.loop = true;
        v.playsInline = true;

        v.play()
            .then(() => setIsPlaying(true))
            .catch(() => setIsPlaying(false));
    }, []);

    /* ===============================
       Play / Pause
    =============================== */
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

    /* ===============================
       Mute
    =============================== */
    const toggleMute = () => {
        const v = videoRef.current;
        if (!v) return;

        v.muted = !v.muted;
        setIsMuted(v.muted);
    };

    /* ===============================
       Humo que sigue al cursor (lag)
    =============================== */
    const target = useRef({ x: 50, y: 50 });
    const p1 = useRef({ x: 50, y: 50 });
    const p2 = useRef({ x: 50, y: 50 });
    const p3 = useRef({ x: 50, y: 50 });
    const raf = useRef<number | null>(null);

    const animateSmoke = () => {
        const el = panelRef.current;
        if (!el) return;

        const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

        p1.current.x = lerp(p1.current.x, target.current.x, 0.08);
        p1.current.y = lerp(p1.current.y, target.current.y, 0.08);

        p2.current.x = lerp(p2.current.x, target.current.x, 0.045);
        p2.current.y = lerp(p2.current.y, target.current.y, 0.045);

        p3.current.x = lerp(p3.current.x, target.current.x, 0.025);
        p3.current.y = lerp(p3.current.y, target.current.y, 0.025);


        el.style.setProperty("--mx1", `${p1.current.x}%`);
        el.style.setProperty("--my1", `${p1.current.y}%`);
        el.style.setProperty("--mx2", `${p2.current.x}%`);
        el.style.setProperty("--my2", `${p2.current.y}%`);
        el.style.setProperty("--mx3", `${p3.current.x}%`);
        el.style.setProperty("--my3", `${p3.current.y}%`);

        raf.current = requestAnimationFrame(animateSmoke);
    };

    const fadeTimeout = useRef<number | null>(null);

    const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
        const el = panelRef.current;
        if (!el) return;

        fadeTimeout.current = window.setTimeout(() => {
            el.classList.remove("is-hovering");

            if (raf.current) cancelAnimationFrame(raf.current);
            raf.current = null;

            fadeTimeout.current = null;
        }, 450);

        const r = el.getBoundingClientRect();
        target.current.x = ((e.clientX - r.left) / r.width) * 100;
        target.current.y = ((e.clientY - r.top) / r.height) * 100;

        el.classList.add("is-hovering");

        if (!raf.current) {
            raf.current = requestAnimationFrame(animateSmoke);
        }
    };

    const onPointerLeave = () => {
        const el = panelRef.current;
        if (!el) return;

        el.classList.remove("is-hovering");
        el.classList.add("is-fading");

        window.setTimeout(() => {
            el.classList.remove("is-fading");
        }, 1200);
    };


    return (
        <aside className="aboutVideo" aria-label="Video del congreso">
            <div
                ref={panelRef}
                className="about__media"
                onPointerMove={onPointerMove}
                onPointerLeave={onPointerLeave}
            >
                {/* Capa de humo */}
                <div className="about__smoke" aria-hidden="true" />

                {/* Frame del video */}
                <div className="about__videoFrame">
                    <video
                        ref={videoRef}
                        className="about__video"
                        src={src}
                        poster={poster}
                        autoPlay
                        muted
                        loop
                        playsInline
                        preload="metadata"
                    />
                    <div className="about__mediaOverlay" />
                </div>

                {/* Controles */}
                <div className="about__controls">
                    <button
                        type="button"
                        className="about__iconBtn"
                        onClick={togglePlay}
                        aria-label={isPlaying ? "Pausar video" : "Reanudar video"}
                    >
                        {isPlaying ? "⏸" : "▶️"}
                    </button>

                    <button
                        type="button"
                        className="about__iconBtn"
                        onClick={toggleMute}
                        aria-label={isMuted ? "Activar sonido" : "Silenciar"}
                    >
                        {isMuted ? "🔇" : "🔊"}
                    </button>
                </div>
            </div>
        </aside>
    );
};

export default AboutVideo;
