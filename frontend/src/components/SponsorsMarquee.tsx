import type { CSSProperties } from 'react';
import './SponsorsMarquee.css';

type Sponsor = {
    id?: string;
    src: string;
    alt: string;
};

type Props = {
    sponsors: Sponsor[];
    speedSeconds?: number;
};

export default function SponsorsMarquee({ sponsors, speedSeconds = 28 }: Props) {
    const track = [...sponsors, ...sponsors];

    return (
        <div className="marquee" style={{ '--speed': `${speedSeconds}s` } as CSSProperties}>
            <div className="marquee__fade marquee__fade--left" />
            <div className="marquee__fade marquee__fade--right" />

            <div className="marquee__track" aria-label="Patrocinadores">
                {track.map((s, i) => (
                    <div
                        className={`marquee__item ${s.id === 'mc' ? 'marquee__item--mc' : ''}`}
                        key={i}
                    >
                        <img src={s.src} alt={s.alt} />
                    </div>
                ))}
            </div>
        </div>
    );
}