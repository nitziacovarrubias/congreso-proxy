// src/components/Faq/FaqList.tsx
import React from "react";
import "./FaqList.css";
import type { FaqItem } from "../../data/faq.data";
import FaqItemRow from "./FaqItemRow.tsx";

type Props = {
    items: FaqItem[];
    openIndex: number;
    onToggle: (idx: number) => void;
};

export default function FaqList({ items, openIndex, onToggle }: Props) {
    return (
        <div className="faqList" role="list">
            {items.map((it, idx) => (
                <FaqItemRow
                    key={it.q + idx}
                    item={it}
                    isOpen={idx === openIndex}
                    onToggle={() => onToggle(idx === openIndex ? -1 : idx)}
                />
            ))}
        </div>
    );
}
