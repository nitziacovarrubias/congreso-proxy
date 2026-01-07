// src/components/Gallery/GallerySection.tsx
import React, { useMemo, useState, useEffect } from "react";
import "./Gallery.css";
import GalleryGrid from "./GalleryGrid.tsx";
import { gallery, type GalleryItem } from "../../data/gallery.data";

export default function GallerySection() {
    const items = useMemo<GalleryItem[]>(() => gallery, []);
    const [activeIdx, setActiveIdx] = useState<number | null>(null);

    const close = () => setActiveIdx(null);
    const onPrev = () =>
        setActiveIdx((i) => (i === null ? null : (i - 1 + items.length) % items.length));
    const onNext = () =>
        setActiveIdx((i) => (i === null ? null : (i + 1) % items.length));

    // Cerrar con ESC
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") close();
            if (e.key === "ArrowLeft") onPrev();
            if (e.key === "ArrowRight") onNext();
        };

        if (activeIdx !== null) window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeIdx]);

    return (
        <section id="galeria" className="gallery">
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

                <GalleryGrid items={items} onOpen={setActiveIdx} />

                {activeIdx !== null && (
                    <div className="gallery__lightbox" role="dialog" aria-modal="true" onClick={close}>
                        <div className="gallery__lightboxInner" onClick={(e) => e.stopPropagation()}>
                            <button className="gallery__x" onClick={close} aria-label="Cerrar">
                                ✕
                            </button>

                            <button
                                className="gallery__nav gallery__nav--left"
                                onClick={onPrev}
                                aria-label="Anterior"
                                >
                                <svg
                                    viewBox="0 0 24 24"
                                    xmlns="http://www.w3.org/2000/svg"
                                    aria-hidden="true"
                                >
                                    <path
                                    fillRule="evenodd"
                                    clipRule="evenodd"
                                    d="M15.7071 4.29289C16.0976 4.68342 16.0976 5.31658 15.7071 5.70711L9.41421 12L15.7071 18.2929C16.0976 18.6834 16.0976 19.3166 15.7071 19.7071C15.3166 20.0976 14.6834 20.0976 14.2929 19.7071L7.29289 12.7071C7.10536 12.5196 7 12.2652 7 12C7 11.7348 7.10536 11.4804 7.29289 11.2929L14.2929 4.29289C14.6834 3.90237 15.3166 3.90237 15.7071 4.29289Z"
                                    fill="currentColor"
                                    />
                                </svg>
                            </button>


                            <figure className="gallery__figure">
                                <img className="gallery__full" src={items[activeIdx].src} alt={items[activeIdx].alt} />
                                <figcaption className="gallery__caption">{items[activeIdx].alt}</figcaption>
                            </figure>

                            <button
                                className="gallery__nav gallery__nav--right"
                                onClick={onNext}
                                aria-label="Siguiente"
                                >
                                <svg
                                    viewBox="0 0 24 24"
                                    xmlns="http://www.w3.org/2000/svg"
                                    aria-hidden="true"
                                >
                                    <path
                                    fillRule="evenodd"
                                    clipRule="evenodd"
                                    d="M8.29289 4.29289C8.68342 3.90237 9.31658 3.90237 9.70711 4.29289L16.7071 11.2929C17.0976 11.6834 17.0976 12.3166 16.7071 12.7071L9.70711 19.7071C9.31658 20.0976 8.68342 20.0976 8.29289 19.7071C7.90237 19.3166 7.90237 18.6834 8.29289 18.2929L14.5858 12L8.29289 5.70711C7.90237 5.31658 7.90237 4.68342 8.29289 4.29289Z"
                                    fill="currentColor"
                                    />
                                </svg>
                            </button>

                        </div>
                    </div>
                )}
            </div>
        </section>
    );
}
