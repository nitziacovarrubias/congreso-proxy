import React from "react";
import type { Sponsor } from "../../data/sponsors.data";

type Props = {
    sponsors: Sponsor[];
};

export default function SponsorsGrid({ sponsors }: Props) {
    return (
        <div className="sponsors__grid">
            {sponsors.map((s) => {
                const isMcLogo = s.id === "mc";
                const isGlobalVoip = s.id === "globalvoip";

                const Card = (
                    <div
                        className={`sponsorCard 
                            ${isMcLogo ? "sponsorCard--mc" : ""} 
                            ${isGlobalVoip ? "sponsorCard--globalvoip" : ""}
                        `}
                        title={s.alt}
                    >
                        <img
                            className={`sponsorCard__logo 
                                ${isMcLogo ? "sponsorCard__logo--mc" : ""} 
                                ${isGlobalVoip ? "sponsorCard__logo--globalvoip" : ""}
                            `}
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