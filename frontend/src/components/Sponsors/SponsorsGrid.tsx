// src/components/Sponsors/SponsorsGrid.tsx
import React from "react";
import type { Sponsor } from "../../data/sponsors.data";

type Props = {
    sponsors: Sponsor[];
};

export default function SponsorsGrid({ sponsors }: Props) {
    return (
        <div className="sponsors__grid">
            {sponsors.map((s) => (
                <div key={s.alt} className="sponsorCard" title={s.alt}>
                    <img className="sponsorCard__logo" src={s.src} alt={s.alt} loading="lazy" />
                </div>
            ))}
        </div>
    );
}
