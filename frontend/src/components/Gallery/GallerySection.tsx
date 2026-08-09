import React, { useMemo, useState, useEffect, useCallback, useRef } from "react";
import "./Gallery.css";
import GalleryGrid from "./GalleryGrid.tsx";
import { gallery, type GalleryItem } from "../../data/gallery.data";

export default function GallerySection() {
    const items = useMemo<GalleryItem[]>(() => gallery, []);
    const total = items.length;

    const previewItems = useMemo(() => items.slice(0, 5), [items]);

    const [activeIdx, setActiveIdx] = useState<number | null>(null);

    const closeBtnRef = useRef<HTMLButtonElement | null>(null);
    const lightboxInnerRef = useRef<HTMLDivElement | null>(null);
    const lastFocusedRef = useRef<HTMLElement | null>(null);

    const close = useCallback(() => setActiveIdx(null), []);
    const onPrev = useCallback(() => {
        setActiveIdx((i) => (i === null ? null : (i - 1 + total) % total));
    }, [total]);
    const onNext = useCallback(() => {
        setActiveIdx((i) => (i === null ? null : (i + 1) % total));
    }, [total]);

    useEffect(() => {
        if (activeIdx === null) return;

        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                e.preventDefault();
                close();
                return;
            }
            if (e.key === "ArrowLeft") {
                e.preventDefault();
                onPrev();
                return;
            }
            if (e.key === "ArrowRight") {
                e.preventDefault();
                onNext();
                return;
            }

            if (e.key === "Tab") {
                const root = lightboxInnerRef.current;
                if (!root) return;

                const focusable = Array.from(
                    root.querySelectorAll<HTMLElement>(
                        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
                    )
                ).filter((el) => !el.hasAttribute("disabled") && !el.getAttribute("aria-hidden"));

                if (!focusable.length) return;

                const first = focusable[0];
                const last = focusable[focusable.length - 1];
                const current = document.activeElement as HTMLElement | null;

                if (!e.shiftKey && current === last) {
                    e.preventDefault();
                    first.focus();
                } else if (e.shiftKey && current === first) {
                    e.preventDefault();
                    last.focus();
                }
            }
        };

        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [activeIdx, close, onPrev, onNext]);

    useEffect(() => {
        const html = document.documentElement;
        const body = document.body;

        if (activeIdx !== null) {
            lastFocusedRef.current = document.activeElement as HTMLElement | null;
            html.classList.add("isLightboxOpen");
            body.classList.add("isLightboxOpen");
            requestAnimationFrame(() => closeBtnRef.current?.focus());
        } else {
            html.classList.remove("isLightboxOpen");
            body.classList.remove("isLightboxOpen");
            lastFocusedRef.current?.focus?.();
            lastFocusedRef.current = null;
        }
    }, [activeIdx]);

    useEffect(() => {
        if (activeIdx === null) return;

        const prev = (activeIdx - 1 + total) % total;
        const next = (activeIdx + 1) % total;

        const imgPrev = new Image();
        imgPrev.src = items[prev]?.src;

        const imgNext = new Image();
        imgNext.src = items[next]?.src;
    }, [activeIdx, items, total]);

    return (
        <section id="galeria" className="gallery custom-pattern">
            <div className="gallery__inner">
                <header className="gallery__header">
                    <div className="gallery__kicker">Galería</div>

                    <div className="gallery__titleWrap">
                        <h2 className="gallery__title">Última edición</h2>
                        <p className="gallery__subtitle">
                            Momentos del congreso pasado: conferencias, talleres, networking y comunidad.
                        </p>
                    </div>
                </header>

                <GalleryGrid items={previewItems} onOpen={(idx) => setActiveIdx(idx)} />

                <div className="gallery__actions">
                    <button
                        className="gallery__moreBtn"
                        type="button"
                        onClick={() => setActiveIdx(0)}
                        aria-label="Ver más fotos"
                        >
                        Ver galería completa <span className="gallery__moreArrow" aria-hidden="true">→</span>
                    </button>
                </div>

                {activeIdx !== null && (
                    <div className="gallery__lightbox" role="dialog" aria-modal="true" onClick={close}>
                        <div
                            className="gallery__lightboxInner"
                            ref={lightboxInnerRef}
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="gallery__counter" aria-hidden="true">
                                {activeIdx + 1}/{total}
                            </div>

                            <button
                                className="gallery__x"
                                ref={closeBtnRef}
                                onClick={close}
                                aria-label="Cerrar"
                                type="button"
                            >
                                ✕
                            </button>

                            <button
                                className="gallery__nav gallery__nav--left"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onPrev();
                                }}
                                aria-label="Anterior"
                                type="button"
                            >
                                <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                                    <path
                                        fillRule="evenodd"
                                        clipRule="evenodd"
                                        d="M15.7071 4.29289C16.0976 4.68342 16.0976 5.31658 15.7071 5.70711L9.41421 12L15.7071 18.2929C16.0976 18.6834 16.0976 19.3166 15.7071 19.7071C15.3166 20.0976 14.6834 20.0976 14.2929 19.7071L7.29289 12.7071C7.10536 12.5196 7 12.2652 7 12C7 11.7348 7.10536 11.4804 7.29289 11.2929L14.2929 4.29289C14.6834 3.90237 15.3166 3.90237 15.7071 4.29289Z"
                                        fill="currentColor"
                                    />
                                </svg>
                            </button>

                            <button
                                className="gallery__nav gallery__nav--right"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onNext();
                                }}
                                aria-label="Siguiente"
                                type="button"
                            >
                                <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                                    <path
                                        fillRule="evenodd"
                                        clipRule="evenodd"
                                        d="M8.29289 4.29289C8.68342 3.90237 9.31658 3.90237 9.70711 4.29289L16.7071 11.2929C17.0976 11.6834 17.0976 12.3166 16.7071 12.7071L9.70711 19.7071C9.31658 20.0976 8.68342 20.0976 8.29289 19.7071C7.90237 19.3166 7.90237 18.6834 8.29289 18.2929L14.5858 12L8.29289 5.70711C7.90237 5.31658 7.90237 4.68342 8.29289 4.29289Z"
                                        fill="currentColor"
                                    />
                                </svg>
                            </button>

                            <div className="gallery__stage">
                                <img className="gallery__full" src={items[activeIdx].src} alt={items[activeIdx].alt} />
                            </div>

                            <div className="gallery__caption">{items[activeIdx].alt}</div>

                            <div className="gallery__thumbs" aria-label="Miniaturas">
                                {items.map((it, idx) => (
                                    <button
                                        key={it.src + idx}
                                        className={`gallery__thumb ${idx === activeIdx ? "is-active" : ""}`}
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setActiveIdx(idx);
                                        }}
                                        aria-label={`Ver: ${it.alt}`}
                                        aria-current={idx === activeIdx ? "true" : "false"}
                                        title={it.alt}
                                    >
                                        <img className="gallery__thumbImg" src={it.src} alt={it.alt} loading="lazy" />
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </section>
    );
}
