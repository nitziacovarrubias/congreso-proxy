import type { CSSProperties } from "react";
import "./SponsorsMarquee.css";

type Sponsor = {
    id?: string;
    src: string;
    alt: string;
    href?: string;
};

type Props = {
    sponsors: Sponsor[];
    speedSeconds?: number;
};

export default function SponsorsMarquee({
    sponsors,
    speedSeconds = 28,
}: Props) {
    const track = [...sponsors, ...sponsors];

    return (
        <div
            className="marquee"
            style={{ "--speed": `${speedSeconds}s` } as CSSProperties}
        >
            <div className="marquee__fade marquee__fade--left" />
            <div className="marquee__fade marquee__fade--right" />

            <div className="marquee__track" aria-label="Patrocinadores">
                {track.map((s, i) => {
                    const isMcLogo = s.id === "mc";
                    const isGlobalVoip = s.id === "globalvoip";

                    const item = (
                        <div
                            className={`marquee__item
                                ${isMcLogo ? "marquee__item--mc" : ""}
                                ${isGlobalVoip ? "marquee__item--globalvoip" : ""}
                            `}
                        >
                            <img
                                className={
                                    isGlobalVoip
                                        ? "marquee__logo--globalvoip"
                                        : ""
                                }
                                src={s.src}
                                alt={s.alt}
                            />
                        </div>
                    );

                    return s.href ? (
                        <a
                            key={`${s.id ?? s.alt}-${i}`}
                            href={s.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="marquee__link"
                            aria-label={`Visitar sitio web de ${s.alt}`}
                        >
                            {item}
                        </a>
                    ) : (
                        <div key={`${s.id ?? s.alt}-${i}`}>
                            {item}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}