import React from "react";
import "./Packages.css";
import PackageCard from "./PackageCard";

const PACKAGES = [
    {
        name: "MEGABYTE",
        price: 1000,
        tagline: "Acceso esencial a la experiencia PROXY.",
        features: ["Conferencias", "Visitas empresariales", "Eventos sociales"],
        cta: "Elegir MEGABYTE",
        accent: "megabyte",
    },
    {
        name: "GIGABYTE",
        price: 1150,
        tagline: "Más aprendizaje con talleres incluidos.",
         features: [
            { text: "Conferencias" },
            { text: "Visitas empresariales" },
            { text: "Eventos sociales" },
            { text: "Talleres", highlight: true }, // ✅ extra vs MEGABYTE
        ],
        cta: "Elegir GIGABYTE",
        accent: "gigabyte",
    },
    {
        name: "TERABYTE",
        price: 1300,
        tagline: "La mejor relación valor/precio.",
        features: [
            { text: "Conferencias" },
            { text: "Visitas empresariales" },
            { text: "Eventos sociales" },
            { text: "Talleres" },
            { text: "Kit de bienvenida", highlight: true }, // ✅ extra vs GIGABYTE
        ],
        cta: "Elegir TERABYTE",
        badge: "Más popular",
        featured: true,
        accent: "terabyte",
    },
    {
        name: "PETABYTE",
        price: 1500,
        tagline: "La experiencia completa PROXY.",
        features: [
            { text: "Conferencias" },
            { text: "Visitas empresariales" },
            { text: "Eventos sociales" },
            { text: "Talleres" },
            { text: "Kit deluxe premium", highlight: true }, // ✅ extra vs TERABYTE
        ],
        cta: "Elegir PETABYTE",
        badge: "Deluxe",
        premium: true,
        accent: "petabyte",
    },
];

export default function Packages() {
    return (
        <section id="paquetes" className="packages">
            <div className="packages__container">
                <header className="packages__header">
                    <p className="packages__eyebrow">PAQUETES</p>
                    <h2 className="packages__title">Elige tu experiencia PROXY</h2>
                    <p className="packages__subtitle">
                        Cuatro niveles pensados para que vivas el congreso como tú quieras: desde lo esencial hasta la experiencia deluxe.
                    </p>
                </header>

                <div className="packages__grid">
                    {PACKAGES.map((p) => (
                        <PackageCard key={p.name} pkg={p} />
                    ))}
                </div>

                <footer className="packages__footnote">
                    <p>
                        *Precios en MXN. Los beneficios pueden estar sujetos a cupo por actividad.
                    </p>
                </footer>
            </div>
        </section>
    );
}
