import { useNavigate } from "react-router-dom";
import type { Package } from "../../data/packages.data";

export default function PackageCard({ pkg }: { pkg: Package }) {
    const navigate = useNavigate();

    const className = [
        "pkg",
        `pkg--${pkg.accent}`,
        pkg.premium ? "pkg--premium" : "",
        pkg.features.length >= 5 ? "pkg--large" : "",
        pkg.soldOut ? "pkg--soldOut" : "",
    ]
        .filter(Boolean)
        .join(" ");

    const price = pkg.price.toLocaleString("es-MX");

    return (
        <article className={className}>
            <div className="pkg__decorDots" aria-hidden="true" />

            <header className="pkg__header">
                <span className="pkg__label">PAQUETE</span>

                <h3 className="pkg__name">
                    {pkg.name}
                </h3>
            </header>

            <ul
                className={`pkg__features ${
                    pkg.features.length >= 5
                        ? "pkg__features--columns"
                        : ""
                }`}
            >
                {pkg.features.map((feature) => {
                    const isDeluxeFeature =
                        feature.highlight &&
                        feature.text.toLowerCase().includes("deluxe");

                    return (
                        <li
                            key={feature.text}
                            className={`pkg__feature ${
                                feature.highlight
                                    ? "pkg__feature--highlight"
                                    : ""
                            }`}
                        >
                            {isDeluxeFeature ? (
                                <>
                                    <span className="pkg__featureLead">Kit </span>
                                    <span className="pkg__featureDeluxe">DELUXE</span>
                                </>
                            ) : (
                                feature.text
                            )}
                        </li>
                    );
                })}
            </ul>

            <div className="pkg__bottom">
                <div className={`pkg__price ${pkg.soldOut ? "pkg__price--soldOut" : ""}`}>
                    <span className="pkg__priceValue">
                        {pkg.soldOut ? "AGOTADO" : `$${price}`}
                    </span>
                </div>

                {!pkg.soldOut && pkg.deposit > 0 && (
                    <p className="pkg__deposit">
                        PRECIO ESPECIAL POR<br />
                        TIEMPO LIMITADO
                    </p>
                )}

                <button
                    className="pkg__cta"
                    type="button"
                    disabled={pkg.soldOut}
                    onClick={() => {
                        if (!pkg.soldOut) {
                            navigate(`/registro?package=${pkg.accent}`);
                        }
                    }}
                >
                    {pkg.soldOut ? "AGOTADO" : pkg.cta}
                </button>
            </div>
        </article>
    );
}
