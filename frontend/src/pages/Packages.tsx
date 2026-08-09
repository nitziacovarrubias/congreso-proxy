import React from "react";
import "../components/Packages/Packages.css";
import PackageCard from "../components/Packages/PackageCard";
import { PACKAGES } from "../data/packages.data";
import robotWebp from "../assets/img/robot_right.webp";

export default function Packages() {
    return (
        <section id="paquetes" className="packages">
            <div className="packages__container">
                <header className="packages__header">
                    <p className="packages__eyebrow">PAQUETES</p>

                    <h2 className="packages__title">
                        Elige tu experiencia PROXY
                    </h2>

                    <p className="packages__subtitle">
                        Cuatro niveles pensados para que vivas el congreso como tú
                        quieras: desde lo esencial hasta la experiencia deluxe.
                    </p>
                </header>

                <div className="packages__grid">
                    {PACKAGES.map((p) => {
                        const isDeluxe =
                            p.name.trim().toLowerCase() === "petabyte";

                        return (
                            <div
                                key={p.name}
                                className={`packages__cardSlot ${
                                    isDeluxe
                                        ? "packages__cardSlot--deluxe"
                                        : ""
                                }`}
                            >
                                <PackageCard pkg={p} />

                                {isDeluxe && (
                                    <img
                                        src={robotWebp}
                                        alt=""
                                        aria-hidden="true"
                                        className="packages__deluxeRobot"
                                        draggable={false}
                                    />
                                )}
                            </div>
                        );
                    })}
                </div>

                <footer className="packages__footnote">
                    <p>
                        *Precios en MXN. Los beneficios pueden estar sujetos a
                        cupo por actividad.
                    </p>
                </footer>
            </div>
        </section>
    );
}