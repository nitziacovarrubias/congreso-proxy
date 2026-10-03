import { useNavigate } from "react-router-dom";
import type { Package } from "../../data/packages.data";

export default function PackageCard({ pkg }: { pkg: Package }) {
    const navigate = useNavigate();

    const className = [
        "pkg",
        `pkg--${pkg.accent}`,
        pkg.premium ? "pkg--premium" : "",
        pkg.features.length >= 5 ? "pkg--large" : "",
    ]
        .filter(Boolean)
        .join(" ");

    const price = pkg.price.toLocaleString("es-MX");
    const deposit = pkg.deposit?.toLocaleString("es-MX");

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
                <div className="pkg__price">
                    <span className="pkg__priceValue">
                        ${price}
                    </span>
                </div>

                {pkg.deposit > 0 && (
                    <p className="pkg__deposit">
                        PUEDES APARTAR TU<br />
                        PAQUETE CON ${deposit}
                    </p>
                )}

                <button
                    className="pkg__cta"
                    type="button"
                    onClick={() =>
                        navigate(`/registro?package=${pkg.accent}`)
                    }
                >
                    {pkg.cta}
                </button>
            </div>
        </article>
    );
}
