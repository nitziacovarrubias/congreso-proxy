// src/components/Location/LocationMap.tsx
import React from "react";
import "./LocationMap.css";

type Props = {
    embedUrl: string;
    mapsUrl: string;
};

export default function LocationMap({ embedUrl, mapsUrl }: Props) {
    return (
        <div className="locationMap">
            <div className="locationMap__frame">
                <iframe
                    className="locationMap__iframe"
                    src={embedUrl}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    allowFullScreen
                    title="Mapa de la sede"
                />

                <a className="locationMap__overlay" href={mapsUrl} target="_blank" rel="noreferrer">
                    Abrir en Google Maps →
                </a>
            </div>
        </div>
    );
}
