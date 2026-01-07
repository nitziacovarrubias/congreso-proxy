// src/components/Location/LocationInfo.tsx
import React from "react";
import "./LocationInfo.css";

type Props = {
    venueName: string;
    addressLine: string;
    cityLine: string;
    mapsUrl: string;
};

export default function LocationInfo({ venueName, addressLine, cityLine, mapsUrl }: Props) {
    return (
        <aside className="locationInfo">
            <div className="locationInfo__card">
                <h3 className="locationInfo__venue">{venueName}</h3>

                <p className="locationInfo__addr">
                    {addressLine}
                    <br />
                    <span className="locationInfo__city">{cityLine}</span>
                </p>

                <ul className="locationInfo__bullets">
                    <li>Acceso cómodo y señalización clara</li>
                    <li>Opciones de estacionamiento cercanas</li>
                    <li>Rutas sugeridas para llegada puntual</li>
                </ul>

                <div className="locationInfo__actions">
                    <a
                        className="locationInfo__btn"
                        href={mapsUrl}
                        target="_blank"
                        rel="noreferrer"
                    >
                        Ver en Google Maps
                    </a>

                    <p className="locationInfo__note">
                        *La ubicación exacta puede actualizarse; revisa el enlace antes de salir.
                    </p>
                </div>
            </div>
        </aside>
    );
}
