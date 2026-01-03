// src/components/Agenda/AgendaDay.tsx
import React from "react";
import type { AgendaDay, AgendaItem } from "../../data/agenda";

type Props = {
    day: AgendaDay;
};

function tagLabel(tag: AgendaItem["tag"]) {
    switch (tag) {
        case "featured":
            return "Destacado";
        case "normal":
            return "Conferencia";
        case "soft":
            return "Info";
        case "social":
            return "Social";
        case "visit":
            return "Visita";
        default:
            return "Evento";
    }
}

// Soporta: "Mañana · Conferencias" | "Tarde - Talleres" | "Noche • Social"
function splitBlockLabel(label: string) {
    const clean = label.replace(/\s+/g, " ").trim();
    const parts = clean.split(/\s*(?:·|•|\||—|–|-)\s*/).filter(Boolean);

    const slot = (parts[0] ?? clean).toLowerCase();

    let tone: "morning" | "afternoon" | "evening" | "other" = "other";
    if (slot.includes("mañana")) tone = "morning";
    else if (slot.includes("tarde")) tone = "afternoon";
    else if (slot.includes("noche")) tone = "evening";

    return {
        slot: parts[0] ?? clean,
        detail: parts.length >= 2 ? parts.slice(1).join(" · ") : "",
        tone,
    };
}


export default function AgendaDayView({ day }: Props) {
    return (
        <div className="agendaDay" aria-label={`Programa del ${day.label}`}>
            <aside className="agendaDay__aside">
                <div className="agendaDay__day">{day.label}</div>
                <p className="agendaDay__focus">{day.focus}</p>
            </aside>

            <div className="agendaDay__main">
                {day.blocks.map((block) => {
                    const { slot, detail, tone } = splitBlockLabel(block.label);

                    return (
                        <section key={block.id} className="agendaBlock" aria-label={block.label}>
                            {/* Columna izquierda (Mañana/Tarde/...) */}
                            <div className="agendaBlock__slot" aria-hidden="true">
                                <span className={`agendaSlot__dot is-${tone}`} />
                                <div className="agendaSlot__text">
                                    <div className="agendaSlot__kicker">{slot}</div>
                                    {detail && <div className="agendaSlot__detail">{detail}</div>}
                                </div>
                            </div>

                            {/* Lista */}
                            <div className="agendaBlock__content">
                                <ul className="agendaList">
                                    {block.items.map((it, idx) => (
                                        <li key={`${block.id}-${idx}`} className={`agendaItem is-${it.tag}`}>
                                            <div className="agendaItem__time">{it.time}</div>

                                            <div className="agendaItem__body">
                                                <div className="agendaItem__title">{it.title}</div>

                                                {it.subtitle && <div className="agendaItem__subtitle">{it.subtitle}</div>}

                                                {(it.location || it.note) && (
                                                    <div className="agendaItem__meta">
                                                        {it.location && <span className="agendaItem__metaBit">{it.location}</span>}
                                                        {it.note && <span className="agendaItem__metaBit">{it.note}</span>}
                                                    </div>
                                                )}
                                            </div>

                                            {/* Tag a la derecha (súper sutil) */}
                                            <div className="agendaItem__right">
                                                <span className={`agendaPill is-${it.tag}`}>{tagLabel(it.tag)}</span>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </section>
                    );
                })}
            </div>
        </div>
    );
}
