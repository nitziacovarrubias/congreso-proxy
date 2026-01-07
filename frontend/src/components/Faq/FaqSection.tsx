// src/pages/FaqSection.tsx
import React, { useMemo, useState } from "react";
import "./FaqSection.css";
import { faqs, type FaqItem } from "../../data/faq.data.ts";
import FaqList from "../Faq/FaqList.tsx";

export default function FaqSection() {
    const items = useMemo<FaqItem[]>(() => faqs, []);
    const [openIndex, setOpenIndex] = useState<number>(0);

    return (
        <section id="faq" className="faq">
            <div className="faq__inner">
                <div className="faq__layout">
                    {/* Left: mega title */}
                    <header className="faq__left">
                        <div className="faq__kicker">FAQ</div>
                        <h2 className="faq__mega">FAQs</h2>

                        <p className="faq__subtitle">
                            Resolvemos lo esencial sobre boletos, acceso, talleres y constancias.
                        </p>

                        <p className="faq__hint">
                            ¿Otra duda? Ve a <a href="#contacto">Contacto</a>.
                        </p>
                    </header>

                    {/* Right: list */}
                    <div className="faq__right">
                        <FaqList items={items} openIndex={openIndex} onToggle={setOpenIndex} />
                    </div>
                </div>
            </div>
        </section>
    );
}
