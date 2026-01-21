// src/components/Sponsors/SponsorsGrid.tsx
import React from "react";
import type { Sponsor } from "../../data/sponsors.data";

type Props = {
    sponsors: Sponsor[];
};

export default function SponsorsGrid({ sponsors }: Props) {
    return (
        <div className="sponsors__grid">
            {sponsors.map((s) => {
                const Card = (
                    <div className="sponsorCard" title={s.alt}>
                        <img
                            className="sponsorCard__logo"
                            src={s.src}
                            alt={s.alt}
                            loading="lazy"
                        />
                    </div>
                );

                return s.href ? (
                    <a
                        key={s.alt}
                        href={s.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="sponsorLink"
                    >
                        {Card}
                    </a>
                ) : (
                    <div key={s.alt}>{Card}</div>
                );
            })}
        </div>
    );
}
