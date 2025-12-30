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

    const PauseIcon = () => (
        <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M7 1H2V15H7V1Z" fill="currentColor" />
            <path d="M14 1H9V15H14V1Z" fill="currentColor" />
        </svg>
    );

    const PlayIcon = () => (
        <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M8 5v14l11-7z" fill="currentColor" />
        </svg>
    );

    const MutedIcon = () => (
        <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
            d="M10 7.22L6.603 10H3v4h3.603L10 16.78V7.22z
                M5.889 16H2a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1h3.889
                l5.294-4.332a.5.5 0 0 1 .817.387v15.89a.5.5
                0 0 1-.817.387L5.89 16z
                M14.05 8.464l1.414-1.414L19 10.586l3.536-3.536
                1.414 1.414L20.414 12l3.536 3.536-1.414 1.414
                L19 13.414l-3.536 3.536-1.414-1.414L17.586
                12 14.05 8.464z"
            fill="currentColor"
            />
        </svg>
    );

    const VolumeIcon = () => (
        <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
            d="M13 7.22L9.603 10H6v4h3.603L13 16.78V7.22z
                M8.889 16H5a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1h3.889
                l5.294-4.332a.5.5 0 0 1 .817.387v15.89a.5.5
                0 0 1-.817.387L8.89 16z
                M18.56 7.169l-1.439 1.439A3.99 3.99 0 0 1 19
                12a3.99 3.99 0 0 1-1.559 3.169l1.422 1.422
                A5.99 5.99 0 0 0 21 12c0-1.842-.83-3.49-2.44-4.831z"
            fill="currentColor"
            />
        </svg>
    );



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
                        {isPlaying ? <PauseIcon /> : <PlayIcon />}
                    </button>

                    <button
                        type="button"
                        className="about__iconBtn"
                        onClick={toggleMute}
                        aria-label={isMuted ? "Activar sonido" : "Silenciar"}
                    >
                        {isMuted ? <MutedIcon /> : <VolumeIcon />}
                    </button>
                </div>
            </div>
        </aside>
    );
};

export default AboutVideo;
