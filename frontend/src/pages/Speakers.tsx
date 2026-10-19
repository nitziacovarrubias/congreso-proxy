import { useCallback, useEffect, useMemo, useState } from "react";
import type { CSSProperties } from "react";
import "../components/Speakers/Speakers.css";
import MoreSpeakers from "../components/Speakers/MoreSpeakers";
import { FaLinkedin, FaInstagram } from "react-icons/fa6";
import { FaUniversity } from "react-icons/fa";
import { HiOutlineCalendarDays, HiOutlineClock } from "react-icons/hi2";
import { agenda, getCongressDate } from "../data/agenda.data";
import type { AgendaDay, AgendaItem } from "../data/agenda.data";
import { EVENT_DATE } from "../config/event";
import proxyBanner from "../assets/speakers/proxy-banner-enhanced.webp";

import arturoImg from "../assets/speakers/arturoBenavidez.png";
import yilenImg from "../assets/speakers/yilen.jpeg";
import alejandroImg from "../assets/speakers/alejandro_estrella.jpeg";
import helenaImg from "../assets/speakers/HelenaNoyola.jpg";
import luicaImg from "../assets/speakers/luica_larios.jpeg";
import raquelImg from "../assets/speakers/raquelTorres.png";
import manuelImg from "../assets/speakers/manuel.jpeg";
import fernandaImg from "../assets/speakers/fernanda_ochoa.jpeg";
import emmaImg from "../assets/speakers/EmmaMuller.jpg";
import jesusImg from "../assets/speakers/jesus_eduardo.jpeg";
import carlosImg from "../assets/speakers/carlosMartinez.jpeg";
import karinaImg from "../assets/speakers/karina_lerma.jpeg";
import arnulfoImg from "../assets/speakers/arnulfo_ochoa.jpeg";

type Speaker = {
    name: string;
    category: string;
    description?: string;
    img: string;
    agendaNames?: string[];
    link?: string;
    linkType?: "linkedin" | "instagram" | "unam";
};

type Presentation = {
    item: AgendaItem;
    day: AgendaDay;
};

const normalize = (value: string) =>
    value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();

function findPresentation(speaker: Speaker): Presentation | null {
    const names = (speaker.agendaNames ?? [speaker.name]).map(normalize);

    for (const day of agenda) {
        for (const block of day.blocks) {
            for (const item of block.items) {
                if (item.tag === "workshop") continue;

                const mentioned = item.speakers?.some((name) =>
                    names.includes(normalize(name))
                );
                const titled = names.includes(normalize(item.title));

                if (mentioned || titled) return { item, day };
            }
        }
    }

    return null;
}

function getPresentationTitle(presentation: Presentation | null): string | null {
    if (!presentation) return null;

    const { item } = presentation;
    if (normalize(item.title).includes("panel de egresados")) return null;

    const title = item.subtitle?.trim();
    if (!title || /^conferencia (internacional|magistral|especial)$/i.test(title)) {
        return null;
    }

    return title;
}

function canFlipSpeaker(speaker: Speaker): boolean {
    if (speaker.description?.trim()) return true;

    const presentation = findPresentation(speaker);
    const title = getPresentationTitle(presentation);

    return Boolean(title && presentation?.item.time?.trim());
}

export default function SpeakersSection() {
    const speakers = useMemo<Speaker[]>(
        () => [
            {
                name: "Arturo Benavides",
                description: "Director de Preventas de Dell Technologies en México, con más de 30 años de trayectoria en tecnología e infraestructura empresarial.",
                category: "Conferencia magistral",
                img: arturoImg,
            },
            {
                name: "Yilen Gómez Maqueo Chew",
                description: "Doctora en Física e investigadora del Instituto de Astronomía de la UNAM. Coordina el proyecto SAINT-EX desde 2016.",
                category: "Conferencia magistral",
                img: yilenImg,
                link: "https://astronomia.unam.mx/comunidad/yilen-gomez-maqueo-chew/",
                linkType: "unam",
            },
            {
                name: "Alejandro Estrella Balderrama",
                description: "Ingeniero de Google Core, enfocado en tecnologías fundamentales e infraestructura a gran escala.",
                category: "Conferencia internacional",
                img: alejandroImg,
                agendaNames: ["Alejandro Estrella"],
                link: "https://www.linkedin.com/in/alejandro-estrella-balderrama-8032b5289/",
                linkType: "linkedin",
            },
            {
                name: "Helena Noyola",
                description: "CEO y fundadora de Sowla y Women Up, especialista en desarrollo de negocios y emprendimiento tecnológico.",
                category: "Conferencia especial",
                img: helenaImg,
                link: "https://www.linkedin.com/in/helenanoyola/",
                linkType: "linkedin",
            },
            {
                name: "Luica Larios",
                description: "Profesional con más de 20 años de experiencia en publicidad digital. Dirige Aura AI, plataforma utilizada por agencias de México y Estados Unidos.",
                category: "Conferencia especial",
                img: luicaImg,
            },
            {
                name: "Raquel Torres",
                category: "Conferencista",
                img: raquelImg,
            },
            {
                name: "Manuel Correa Martínez",
                category: "Conferencista",
                img: manuelImg,
                link: "https://www.linkedin.com/in/manuel-correa-519854252/",
                linkType: "linkedin",
            },
            {
                name: "Fernanda Ochoa",
                category: "Conferencista",
                img: fernandaImg,
                link: "https://www.linkedin.com/in/fernandaochoa8/",
                linkType: "linkedin",
            },
            {
                name: "Emma Müller",
                category: "Conferencista",
                img: emmaImg,
                agendaNames: ["Emma Muller"],
                link: "https://www.linkedin.com/in/emma-m%C3%BCller-275043282/",
                linkType: "linkedin",
            },
            {
                name: "Jesús Eduardo Díaz Almada",
                category: "Panel de egresados",
                img: jesusImg,
                agendaNames: ["Eduardo Díaz Almada"],
            },
            {
                name: "Carlos Martínez",
                category: "Panel de egresados",
                img: carlosImg,
            },
            {
                name: "Karina Lerma",
                category: "Panel de egresados",
                img: karinaImg,
            },
            {
                name: "Arnulfo Ochoa",
                category: "Panel de egresados",
                img: arnulfoImg,
            },
        ],
        []
    );

    const [active, setActive] = useState(0);
    const [flippedIndex, setFlippedIndex] = useState<number | null>(null);

    const go = useCallback(
        (index: number) => {
            const next = Math.max(0, Math.min(speakers.length - 1, index));
            setFlippedIndex(null);
            setActive(next);
        },
        [speakers.length]
    );

    const selectCard = (index: number) => {
        if (index !== active) {
            go(index);
        } else if (canFlipSpeaker(speakers[index])) {
            setFlippedIndex((current) => (current === index ? null : index));
        }
    };

    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            const target = event.target as HTMLElement | null;
            if (target?.closest("input, textarea, select, [contenteditable='true']")) return;

            if (event.key === "ArrowLeft") go(active - 1);
            if (event.key === "ArrowRight") go(active + 1);
            if (event.key === "Escape") setFlippedIndex(null);
        };

        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [active, go]);

    return (
        <section id="conferencistas" className="speakers">
            <header className="speakers__header">
                <div className="speakers__kicker">CONFERENCISTAS</div>
                <div className="speakers__titleWrap">
                    <h2 className="speakers__title">Expertos invitados</h2>
                    <p className="speakers__subtitle">
                        Referentes de la industria que compartirán su experiencia, aprendizajes clave y
                        tendencias que están definiendo el futuro de la tecnología.
                    </p>
                </div>
            </header>

            <div className="speakers__stage">
                <div className="speakers__fade speakers__fade--left" />
                <div className="speakers__fade speakers__fade--right" />

                <div className="speakers__track" role="list" aria-label="Conferencistas">
                    {speakers.map((speaker, index) => {
                        const offset = index - active;
                        const abs = Math.abs(offset);
                        const isActive = offset === 0;
                        const canFlip = canFlipSpeaker(speaker);
                        const isFlipped = isActive && canFlip && flippedIndex === index;
                        const dir = Math.sign(offset);
                        const X = [0, 420, 660, 820, 960];
                        const x = dir * (X[abs] ?? 1100);
                        const rotY = dir * (abs === 0 ? 0 : 16 + (abs - 1) * 3);
                        const rotZ = dir * (abs === 0 ? 0 : 0.6);
                        const y = abs === 0 ? 0 : abs * 6;
                        const scale = isActive ? 1.05 : 0.98 - abs * 0.025;

                        const style: CSSProperties = {
                            transform: `translate(-50%, -50%) translateX(${x}px) translateY(${y}px) rotateY(${rotY}deg) rotateZ(${rotZ}deg) scale(${scale})`,
                            zIndex: 100 - abs * 10 + (dir === -1 ? 1 : 0),
                            pointerEvents: abs <= 4 ? "auto" : "none",
                        };

                        const presentation = findPresentation(speaker);
                        const presentationTitle = getPresentationTitle(presentation);
                        const congressDay = presentation
                            ? getCongressDate(EVENT_DATE, presentation.day.offset)
                            : null;
                        const dateLabel = congressDay
                            ? `${congressDay.weekday} ${congressDay.label}`
                            : null;
                        const timeLabel = presentation?.item.time?.trim() || null;

                        return (
                            <article
                                key={speaker.name}
                                className={`speakerCard${isActive ? " is-active" : ""}${isFlipped ? " is-flipped" : ""}${canFlip ? " can-flip" : ""}`}
                                style={style}
                                role="listitem"
                            >
                                <div className="speakerCard__flipInner">
                                    <div className="speakerCard__face speakerCard__face--front" aria-hidden={isFlipped}>
                                        <div className="speakerCard__top">
                                            <div className="speakerCard__name">
                                                <span className="speakerCard__first">{speaker.name.split(" ")[0]}</span>{" "}
                                                <span className="speakerCard__last">{speaker.name.split(" ").slice(1).join(" ")}</span>
                                            </div>
                                        </div>

                                        <div className="speakerCard__panel">
                                            <div className="speakerCard__photoWindow">
                                                <img className="speakerCard__photo" src={speaker.img} alt={speaker.name} />
                                            </div>
                                        </div>

                                        <div className="speakerCard__footer">
                                            <div className="speakerCard__meta">
                                                <div className="speakerCard__company">
                                                    {speaker.category === "Panel de egresados" ? "Panelista" : "Conferencista"}
                                                </div>
                                            </div>
                                            {speaker.link && (
                                                <a
                                                    className="speakerCard__linkedin"
                                                    href={speaker.link}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    tabIndex={isFlipped || !isActive ? -1 : 0}
                                                    aria-label={
                                                        speaker.linkType === "unam"
                                                            ? `Perfil de ${speaker.name} en la UNAM`
                                                            : speaker.linkType === "instagram"
                                                              ? `Instagram de ${speaker.name}`
                                                              : `LinkedIn de ${speaker.name}`
                                                    }
                                                >
                                                    {speaker.linkType === "unam" ? <FaUniversity /> :
                                                        speaker.linkType === "instagram" ? <FaInstagram /> : <FaLinkedin />}
                                                </a>
                                            )}
                                        </div>
                                        {(!isActive || canFlip) && (
                                            <button
                                                type="button"
                                                className="speakerCard__faceButton"
                                                onClick={() => selectCard(index)}
                                                tabIndex={isFlipped || abs > 4 ? -1 : 0}
                                                aria-label={isActive
                                                    ? `Ver información de ${speaker.name}`
                                                    : `Seleccionar a ${speaker.name}`}
                                                aria-pressed={isActive && isFlipped}
                                            />
                                        )}
                                    </div>

                                    {canFlip && (
                                        <div className="speakerCard__face speakerCard__face--back" aria-hidden={!isFlipped}>
                                            <div className="speakerCard__backBanner" aria-hidden="true">
                                                <img src={proxyBanner} alt="" />
                                            </div>

                                            <div className="speakerCard__backPortrait">
                                                <img src={speaker.img} alt="" loading={abs > 2 ? "lazy" : "eager"} />
                                            </div>

                                            <div className="speakerCard__backContent">
                                                <h3 className="speakerCard__backName">{speaker.name}</h3>

                                                {presentationTitle && (
                                                    <p className="speakerCard__backTalk">{presentationTitle}</p>
                                                )}

                                                {presentation && (dateLabel || timeLabel) && (
                                                    <div className="speakerCard__backSchedule">
                                                        {dateLabel && (
                                                            <span><HiOutlineCalendarDays aria-hidden="true" />{dateLabel}</span>
                                                        )}
                                                        {timeLabel && (
                                                            <span><HiOutlineClock aria-hidden="true" />{timeLabel}</span>
                                                        )}
                                                    </div>
                                                )}

                                                {speaker.description && (
                                                    <p className="speakerCard__backDescription">{speaker.description}</p>
                                                )}
                                            </div>

                                            <button
                                                type="button"
                                                className="speakerCard__faceButton"
                                                onClick={() => selectCard(index)}
                                                tabIndex={isFlipped ? 0 : -1}
                                                aria-label={`Volver a la fotografía de ${speaker.name}`}
                                            />
                                        </div>
                                    )}
                                </div>
                            </article>
                        );
                    })}
                </div>
            </div>

            <div className="speakers__nav" aria-label="Navegación de conferencistas">
                <button
                    type="button"
                    className="speakers__navBtn"
                    onClick={() => go(active - 1)}
                    disabled={active === 0}
                    aria-label="Conferencista anterior"
                >
                    ←
                </button>
                <div className="speakers__dots" aria-label="Indicadores">
                    {speakers.map((speaker, index) => (
                        <button
                            type="button"
                            key={speaker.name}
                            className={`dot ${index === active ? "is-active" : ""}`}
                            onClick={() => go(index)}
                            aria-label={`Ir a ${speaker.name}`}
                            aria-current={index === active ? "true" : undefined}
                        />
                    ))}
                </div>
                <button
                    type="button"
                    className="speakers__navBtn"
                    onClick={() => go(active + 1)}
                    disabled={active === speakers.length - 1}
                    aria-label="Conferencista siguiente"
                >
                    →
                </button>
            </div>
            <MoreSpeakers />
        </section>
    );
}
