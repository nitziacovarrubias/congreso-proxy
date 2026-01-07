// src/components/Faq/FaqItemRow.tsx
import React from "react";
import "./FaqItemRow.css";
import type { FaqItem } from "../../data/faq.data";


type Props = {
    item: FaqItem;
    isOpen: boolean;
    onToggle: () => void;
};

const PlusIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path d="M6 12H18M12 6V18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

const MinusIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path d="M6 12L18 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

const DownIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path d="M12 7L12 16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M8 13L12 17L16 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

export default function FaqItemRow({ item, isOpen, onToggle }: Props) {
    return (
        <div className={`faqItem ${isOpen ? "is-open" : ""}`} role="listitem">
            <button
                className="faqItem__q"
                type="button"
                onClick={onToggle}
                aria-expanded={isOpen}
            >
                <span className="faqItem__qText">{item.q}</span>

                <span className="faqItem__icon" aria-hidden="true">
                    <span className="faqIcon faqIcon--plus"><PlusIcon /></span>
                    <span className="faqIcon faqIcon--down"><DownIcon /></span>

                    <span className="faqIcon faqIcon--minus"><MinusIcon /></span>
                </span>
            </button>

            <div className="faqItem__a" aria-hidden={!isOpen}>
                <div className="faqItem__aInner">{item.a}</div>
            </div>
        </div>
    );
}