import React from "react";
import { useNavigate } from "react-router-dom";
import type { Package } from "../../data/packages.data";

const CheckIcon = () => (
    <svg className="pkg__check" viewBox="0 0 20 20" aria-hidden="true">
        <path d="M7.6 13.6 4.7 10.7l-1.3 1.3 4.2 4.2L17 6.8l-1.3-1.3z" />
    </svg>
);

export default function PackageCard({ pkg }: { pkg: Package }) {
    const navigate = useNavigate();
    const className = [
        "pkg",
        pkg.featured ? "pkg--featured" : "",
        pkg.premium ? "pkg--premium" : "",
        pkg.accent ? `pkg--${pkg.accent}` : "",
    ]
        .filter(Boolean)
        .join(" ");

    const price = pkg.price.toLocaleString("es-MX");

    return (
        <article className={className}>
            {pkg.premium ? (
                <>
                    <div className="pkg__ribbon pkg__ribbon--deluxe">Deluxe</div>
                    <div className="pkg__sparkles" aria-hidden="true" />
                </>
            ) : pkg.badge ? (
                pkg.featured ? (
                    <div className="pkg__ribbon pkg__ribbon--popular">{pkg.badge}</div>
                ) : (
                    <div className="pkg__badge">{pkg.badge}</div>
                )
            ) : null}

            <div className="pkg__top">
                <h3 className="pkg__name">{pkg.name}</h3>
                <p className="pkg__tagline">{pkg.tagline}</p>
            </div>

            <div className="pkg__price">
                <span className="pkg__currency">$</span>
                <span className="pkg__amount">{price}</span>
                <span className="pkg__mxn">MXN</span>
            </div>

            <ul className="pkg__features">
                {pkg.features.map((f, index) => {
                    const text = typeof f === "string" ? f : f.text;
                    const highlight = typeof f === "string" ? false : !!f.highlight;
                    const isDeluxe =
                        pkg.premium && highlight && index === pkg.features.length - 1;

                    return (
                        <li
                            key={text}
                            className={`pkg__feature
                ${highlight ? "pkg__feature--extra" : ""}
                ${isDeluxe ? "pkg__feature--deluxe" : ""}`}
                        >
                            <CheckIcon />
                            <span>{text}</span>
                            {highlight && (
                                <span className="pkg__extraTag">
                                    {isDeluxe ? "Nuevo" : "+ Incluye"}
                                </span>
                            )}
                        </li>
                    );
                })}
            </ul>

            <button className="pkg__cta" type="button" onClick={() => navigate(`/registro?package=${pkg.accent}`)}>
                {pkg.cta}
            </button>

            <p className="pkg__hint">Cupo limitado en talleres y visitas.</p>
        </article>
    );
}