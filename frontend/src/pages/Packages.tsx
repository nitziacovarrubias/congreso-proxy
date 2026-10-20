import { useState } from "react";
import "../components/Packages/Packages.css";
import PackageCard from "../components/Packages/PackageCard";
import { PACKAGES } from "../data/packages.data";
import robotWebp from "../assets/img/robot_right.webp";

export default function Packages() {
    const [audience, setAudience] = useState<"UNIVERSITY" | "HIGH_SCHOOL">("UNIVERSITY");
    const visiblePackages = PACKAGES.filter(
        (pkg) =>
            (pkg.audience ?? "UNIVERSITY") === audience,
    );
    return (
        <section id="paquetes" className="packages">
            <div className="packages__container">
                <header className="packages__header">
                    <p className="packages__eyebrow">PAQUETES</p>

                    <h2 className="packages__title">
                        Elige tu experiencia PROXY
                    </h2>

                    <p className="packages__subtitle">
                        {audience === "HIGH_SCHOOL" ? "Carnets especiales para preparatorias." : <>
                            MEGABYTE está disponible con acceso completo a conferencias,
                            talleres, visitas industriales y eventos sociales.
                        </>}
                    </p>
                </header>

                <div className="packages__tabs" role="group" aria-label="Tipo de paquetes">
                    <button type="button" aria-pressed={audience === "UNIVERSITY"} onClick={() => setAudience("UNIVERSITY")}>UNIVERSIDAD</button>
                    <button type="button" aria-pressed={audience === "HIGH_SCHOOL"} onClick={() => setAudience("HIGH_SCHOOL")}>PREPARATORIA</button>
                </div>

                <div className={`packages__grid ${audience === "HIGH_SCHOOL" ? "packages__grid--highSchool" : ""}`}>
                    {visiblePackages.map((p) => {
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
