import React, { useMemo } from "react";
import "./MoreSpeakers.css";

type MoreSpeaker = {
    name: string; 
    role: string;
    company: string;
    img: string;
    link?: string;
};

type Props = {
    onSelect?: (index: number) => void;
};

export default function MoreSpeakers({ onSelect }: Props) {
    const moreSpeakers = useMemo<MoreSpeaker[]>(
        () => [
            {
                name: "Michelle Bu",
                role: "Head of Developer Experience and Product Platform",
                company: "Stripe",
                img: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=900&auto=format&fit=crop&q=60",
                link: "#",
            },
            {
                name: "Dan Chandre",
                role: "SVP, Commercial",
                company: "Squarespace",
                img: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=900&auto=format&fit=crop&q=60",
                link: "#",
            },
            {
                name: "Curtis Crawford",
                role: "Director and GM, Fintech and Loyalty",
                company: "Wayfair",
                img: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=900&auto=format&fit=crop&q=60",
                link: "#",
            },
            {
                name: "John Fiedler",
                role: "EVP, Product and Engineering",
                company: "Fox",
                img: "https://images.unsplash.com/photo-1520975916090-3105956dac38?w=900&auto=format&fit=crop&q=60",
                link: "#",
            },
            {
                name: "Tanya Khakbaz",
                role: "Head of Product Marketing",
                company: "Stripe",
                img: "https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?w=900&auto=format&fit=crop&q=60",
                link: "#",
            },
            {
                name: "Ara Kharazian",
                role: "Economist",
                company: "Ramp",
                img: "https://images.unsplash.com/photo-1520975682038-8d1f64d8f4b2?w=900&auto=format&fit=crop&q=60",
                link: "#",
            },
            {
                name: "Emily Sands",
                role: "Head of Information",
                company: "Stripe",
                img: "https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?w=900&auto=format&fit=crop&q=60",
                link: "#",
            },
            {
                name: "Henri Stern",
                role: "CEO",
                company: "Privy",
                img: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=900&auto=format&fit=crop&q=60",
                link: "#",
            },
            {
                name: "Tony Vardiman",
                role: "VP, Global Payments and Operations",
                company: "Cloudbeds",
                img: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=900&auto=format&fit=crop&q=60",
                link: "#",
            },
        ],
        []
    );

    const splitName = (full: string) => {
        const parts = full.trim().split(" ");
        const first = parts.shift() ?? "";
        const last = parts.join(" ");
        return { first, last };
    };

    return (
        <section id="moreSpeakers" className="moreSpeakers" aria-label="Más conferencistas">
            <p className="moreSpeakers__label">Más conferencistas</p>

            <ul className="moreSpeakers__list">
                {moreSpeakers.map((sp, i) => {
                    const { first, last } = splitName(sp.name);

                    return (
                        <li key={`${sp.name}-${i}`} className="moreSpeakers__row">
                            <button
                                type="button"
                                className="moreSpeakers__rowBtn"
                                onClick={() => onSelect?.(i)}
                            >
                                <div className="moreSpeakers__left">
                                    <span className="moreSpeakers__thumb" aria-hidden="true">
                                        <img src={sp.img} alt="" loading="lazy" />
                                    </span>

                                    <span className="moreSpeakers__name">
                                        <span className="moreSpeakers__first">{first}</span>{" "}
                                        <span className="moreSpeakers__last">{last}</span>
                                    </span>
                                </div>

                                <div className="moreSpeakers__right">
                                    <div className="moreSpeakers__meta">
                                        <span className="moreSpeakers__company">{sp.company}</span>
                                        <span className="moreSpeakers__role">{sp.role}</span>
                                    </div>

                                    <a
                                        className="moreSpeakers__in"
                                        href={sp.link ?? "#"}
                                        onClick={(e) => e.stopPropagation()}
                                        aria-label={`LinkedIn de ${sp.name}`}
                                    >
                                        in
                                    </a>
                                </div>
                            </button>
                        </li>
                    );
                })}
            </ul>

            <p className="moreSpeakers__foot">
                Pronto anunciaremos más conferencistas.
            </p>
        </section>
    );
}
