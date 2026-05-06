import React from "react";
import type { AgendaDay, AgendaItem } from "../../data/agenda.data";
import { getCongressDate } from "../../data/agenda.data";
import { EVENT_DATE } from "../../config/event";

type Props = {
    day: AgendaDay;
};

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

type IconProps = { size?: number; className?: string };

function StarIcon({ size = 16, className = "" }: IconProps) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} xmlns="http://www.w3.org/2000/svg">
            <path
                d="M12 3.5l2.2 4.95c.2.46.3.69.47.85.16.15.35.26.56.33.22.08.47.1.98.15l5.39.57-4.02 3.62c-.38.34-.57.51-.68.72-.1.2-.16.43-.17.66-.01.24.04.48.14.96l1.12 5.3-4.7-2.7c-.44-.25-.66-.38-.9-.42a1.2 1.2 0 0 0-.38 0c-.24.04-.46.17-.9.42l-4.7 2.7 1.12-5.3c.1-.48.15-.72.14-.96a1.3 1.3 0 0 0-.17-.66c-.11-.21-.3-.38-.68-.72L2.4 10.35l5.39-.57c.51-.05.76-.07.98-.15.21-.07.4-.18.56-.33.17-.16.27-.39.47-.85L12 3.5z"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

function MicIcon({ size = 16, className = "" }: IconProps) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} xmlns="http://www.w3.org/2000/svg">
            <path d="M12 14a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v5a3 3 0 0 0 3 3Z" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
            <path d="M19 11a7 7 0 0 1-14 0" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
            <path d="M12 18v3" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
            <path d="M8 21h8" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
        </svg>
    );
}

function BuildingIcon({ size = 16, className = "" }: IconProps) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} xmlns="http://www.w3.org/2000/svg">
            <path d="M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
            <path d="M18 21v-9a2 2 0 0 1 2-2h0a2 2 0 0 1 2 2v11" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
            <path d="M8 7h4M8 11h4M8 15h4" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
        </svg>
    );
}

function UsersIcon({ size = 16, className = "" }: IconProps) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} xmlns="http://www.w3.org/2000/svg">
            <path d="M16 11a3 3 0 1 0-3-3 3 3 0 0 0 3 3Z" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
            <path d="M7.5 11a3 3 0 1 0-3-3 3 3 0 0 0 3 3Z" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
            <path d="M21 20a5 5 0 0 0-8-4" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
            <path d="M3 20a5 5 0 0 1 9-3" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
        </svg>
    );
}

function InfoIcon({ size = 16, className = "" }: IconProps) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} xmlns="http://www.w3.org/2000/svg">
            <path d="M12 21a9 9 0 1 0-9-9 9 9 0 0 0 9 9Z" stroke="currentColor" strokeWidth={2} />
            <path d="M12 10v6" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
            <path d="M12 7h.01" stroke="currentColor" strokeWidth={3} strokeLinecap="round" />
        </svg>
    );
}

function SparklesIcon({ size = 16, className = "" }: IconProps) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} xmlns="http://www.w3.org/2000/svg">
            <path d="M12 3l1.55 4.45L18 9l-4.45 1.55L12 15l-1.55-4.45L6 9l4.45-1.55L12 3Z" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
            <path d="M19 14l.8 2.2L22 17l-2.2.8L19 20l-.8-2.2L16 17l2.2-.8L19 14Z" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
            <path d="M5 14l.8 2.2L8 17l-2.2.8L5 20l-.8-2.2L2 17l2.2-.8L5 14Z" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}

function WorkshopIcon({ size = 16, className = "" }: IconProps) {
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            className={className}
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
        >
            <rect
                x="3"
                y="4"
                width="18"
                height="12"
                rx="2"
                stroke="currentColor"
                strokeWidth={2}
            />

            <path
                d="M2 18h20"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
            />

            <path
                d="M8 18h8"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
            />
        </svg>
    );
}

function tagLabel(tag: AgendaItem["tag"]) {
    switch (tag) {
        case "featured":
            return "Destacado";
        case "normal":
            return "Conferencia";
        case "workshop":
            return "Taller";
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

function tagIcon(tag: AgendaItem["tag"]) {
    switch (tag) {
        case "featured":
            return <StarIcon />;
        case "normal":
            return <MicIcon />;
        case "workshop":
            return <WorkshopIcon />;
        case "visit":
            return <BuildingIcon />;
        case "social":
            return <UsersIcon />;
        case "soft":
        default:
            return <InfoIcon />;
    }
}

function itemLabel(item: AgendaItem) {
    if (item.status === "pending" && item.tag === "normal") return "Sorpresa";
    return tagLabel(item.tag);
}

function itemIcon(item: AgendaItem) {
    if (item.status === "pending" && item.tag === "normal") return <SparklesIcon />;
    return tagIcon(item.tag);
}

const LocationIcon = () => (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" aria-hidden="true">
        <path
            d="M12 21C15.5 17.4 19 14.1764 19 10.2C19 6.22355 15.866 3 12 3C8.13401 3 5 6.22355 5 10.2C5 14.1764 8.5 17.4 12 21Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        />
        <path
            d="M12 12C13.1046 12 14 11.1046 14 10C14 8.89543 13.1046 8 12 8C10.8954 8 10 8.89543 10 10C10 11.1046 10.8954 12 12 12Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </svg>
);

export default function AgendaDayView({ day }: Props) {
    const meta = getCongressDate(EVENT_DATE, day.offset);

    return (
        <div className="agendaDay" aria-label={`Programa del ${meta.label}`}>
            <aside className="agendaDay__aside">
                <div className="agendaDay__day">{meta.label}</div>
                <p className="agendaDay__focus">{day.focus}</p>
            </aside>

            <div className="agendaDay__main">
                {day.blocks.map((block) => {
                    const { slot, detail, tone } = splitBlockLabel(block.label);

                    return (
                        <section key={block.id} className="agendaBlock" aria-label={block.label}>
                            <div className="agendaBlock__slot" aria-hidden="true">
                                <span className={`agendaSlot__dot is-${tone}`} />
                                <div className="agendaSlot__text">
                                    <div className="agendaSlot__kicker">{slot}</div>
                                    {detail && <div className="agendaSlot__detail">{detail}</div>}
                                </div>
                            </div>

                            <div className="agendaBlock__content">
                                <ul className="agendaList">
                                    {block.items.map((it, idx) => {
                                        const pending = it.status === "pending" && it.tag === "normal";

                                        return (
                                            <li
                                                key={`${block.id}-${idx}`}
                                                className={`agendaItem is-${it.tag}${pending ? " is-pending" : ""}`}
                                            >
                                                <div className="agendaItem__time">{it.time}</div>

                                                <div className="agendaItem__body">
                                                    <div className="agendaItem__title">{it.title}</div>

                                                    {it.subtitle && (
                                                        <div className="agendaItem__subtitle">{it.subtitle}</div>
                                                    )}

                                                    {(it.location || it.note) && (
                                                        <div className="agendaItem__meta">
                                                            {it.location && (
                                                                <span className="agendaItem__metaBit agendaItem__location">
                                                                    <LocationIcon />
                                                                    <span>{it.location}</span>
                                                                </span>
                                                            )}
                                                            {it.note && (
                                                                <span className="agendaItem__metaBit">{it.note}</span>
                                                            )}
                                                        </div>
                                                    )}
                                                </div>

                                                <div className="agendaItem__right">
                                                    <span
                                                        className={`agendaPill is-${it.tag}${pending ? " is-pending" : ""}`}
                                                        title={itemLabel(it)}
                                                        aria-label={itemLabel(it)}
                                                    >
                                                        <span className="agendaPill__icon" aria-hidden="true">
                                                            {itemIcon(it)}
                                                        </span>
                                                        <span className="agendaPill__text">{itemLabel(it)}</span>
                                                    </span>
                                                </div>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>
                        </section>
                    );
                })}
            </div>
        </div>
    );
}