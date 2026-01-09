import React from "react";
import "./Contact.css";
import { contactFooterData } from "../../data/contact.data";

export default function ContactSection() {
    const d = contactFooterData;

    return (
        <footer id="contacto" className="cFooter">
            <div className="cFooter__inner">
                <div className="cFooter__top">
                    <div className="cFooter__col cFooter__brand">
                        <div className="cFooter__logoRow">
                            <img className="cFooter__logo" src={d.brand.logoSrc} alt="PROXY" />
                            <span className="cFooter__brandName">{d.brand.name}</span>
                        </div>

                        <p className="cFooter__text">{d.brand.description}</p>

                        <a className="cFooter__cta" href={d.brand.ctaHref}>
                            {d.brand.ctaLabel}
                        </a>
                    </div>

                    <div className="cFooter__col">
                        <h4 className="cFooter__title">{d.contactTitle}</h4>

                        <ul className="cFooter__list">
                            {d.contactItems.map((it, idx) => {
                                const Icon = it.icon;

                                return (
                                    <li className="cFooter__item" key={`${it.label}-${idx}`}>
                                        <span className="cFooter__icon" aria-hidden="true">
                                            <Icon />
                                        </span>

                                        {it.href ? (
                                            <a
                                                className="cFooter__link"
                                                href={it.href}
                                                target={it.external ? "_blank" : undefined}
                                                rel={it.external ? "noreferrer" : undefined}
                                            >
                                                {it.label}
                                            </a>
                                        ) : (
                                            <span>{it.label}</span>
                                        )}
                                    </li>
                                );
                            })}
                        </ul>
                    </div>

                    <div className="cFooter__col">
                        <h4 className="cFooter__title">{d.socialsTitle}</h4>

                        <div className="cFooter__socials">
                            {d.socials.map((s) => {
                                const Icon = s.icon;
                                return (
                                    <a
                                        key={s.label}
                                        className="cFooter__socialBtn"
                                        href={s.href}
                                        aria-label={s.label}
                                        title={s.label}
                                        target={s.href.startsWith("http") ? "_blank" : undefined}
                                        rel={s.href.startsWith("http") ? "noreferrer" : undefined}
                                    >
                                        <Icon />
                                    </a>
                                );
                            })}
                        </div>
                    </div>

                    <div className="cFooter__col">
                        <h4 className="cFooter__title">
                            {d.termsTitle}
                        </h4>

                        <div className="cFooter__terms">
                            {d.terms.map((t) => (
                                <a
                                    key={t.label}
                                    className="cFooter__termLink"
                                    href={t.href}
                                    target={t.external ? "_blank" : undefined}
                                    rel={t.external ? "noreferrer" : undefined}
                                >
                                    {t.label}
                                </a>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="cFooter__bottom">
                    <span>{d.bottomLeft}</span>

                    <div>
                        <span className="cFooter__meta">{d.bottomRight.date}</span>
                        <br />
                        <span className="cFooter__meta">{d.bottomRight.place}</span>
                    </div>
                </div>
            </div>
        </footer>
    );
}
