// src/components/Sponsors/SponsorsSection.tsx
import React from "react";
import "./Sponsors.css";
import { SPONSORS } from "../../data/sponsors.data";
import SponsorsGrid from "./SponsorsGrid";

export default function SponsorsSection() {
    return (
        <section id="sponsors" className="sponsors">
            <div className="sponsors__container">
                <header className="sponsors__header">
                    <p className="sponsors__eyebrow">SPONSORS</p>
                    <h2 className="sponsors__title">Aliados que hacen posible PROXY</h2>
                    <p className="sponsors__subtitle">
                        Marcas y organizaciones que impulsan la innovación, el talento y la comunidad.
                    </p>
                </header>

                <SponsorsGrid sponsors={SPONSORS} />
            </div>
        </section>
    );
}
