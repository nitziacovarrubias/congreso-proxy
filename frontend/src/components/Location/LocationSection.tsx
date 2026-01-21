// src/components/Location/LocationSection.tsx
import React from "react";
import "./LocationSection.css";
import LocationInfo from "./LocationInfo.tsx";
import LocationMap from "./LocationMap.tsx";
import photoUrl from '../../assets/img/location.jpg'

type Props = {
    eyebrow?: string;
    title?: string;
    subtitle?: string;

    venueName: string;
    addressLine: string;
    cityLine: string;

    mapsUrl: string;      // link a Google Maps (abrir en pestaña)
    embedUrl: string;     // iframe embed URL
};

export default function LocationSection({
    eyebrow = "UBICACIÓN",
    title = "Sede del Congreso PROXY 2026",
    subtitle = "Encuentra la sede, revisa rutas y planea tu llegada con anticipación.",
    venueName,
    addressLine,
    cityLine,
    mapsUrl,
    embedUrl,
}: Props) {
    return (
        <section id="ubicacion" className="location">
            <div className="location__inner">
                <header className="location__header">
                    <div className="location__kicker">{eyebrow}</div>
                    <div className="location__titleWrap">
                        <h2 className="location__title">{title}</h2>
                        <p className="location__subtitle">{subtitle}</p>
                    </div>
                </header>

                <div className="location__mapWrap">
                    <LocationMap embedUrl={embedUrl} mapsUrl={mapsUrl} />
                </div>

                <div className="location__cardFloat">
                    <LocationInfo
                        venueName={venueName}
                        addressLine={addressLine}
                        cityLine={cityLine}
                        mapsUrl={mapsUrl}
                        photoUrl={photoUrl}
                    />
                </div>
            </div>
        </section>
    );
}
