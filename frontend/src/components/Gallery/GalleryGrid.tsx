// src/components/Gallery/GalleryGrid.tsx
import React from "react";
import type { GalleryItem } from "../../data/gallery.data";

type Props = {
  items: GalleryItem[];
  onOpen: (idx: number) => void;
};

export default function GalleryGrid({ items, onOpen }: Props) {
  // Partir en filas de 3
  const rows: { items: GalleryItem[]; startIdx: number }[] = [];
  for (let i = 0; i < items.length; i += 3) {
    rows.push({ items: items.slice(i, i + 3), startIdx: i });
  }

  const rowClass = (rowIndex: number) => {
    const mod = rowIndex % 3;
    return mod === 0 ? "is-a" : mod === 1 ? "is-b" : "is-c";
  };

  return (
    <div className="galleryRows">
      {rows.map((row, rIdx) => (
        <div key={rIdx} className={`galleryRow ${rowClass(rIdx)}`}>
          {row.items.map((it, localIdx) => {
            const idx = row.startIdx + localIdx;
            return (
              <button
                key={it.src + idx}
                className="galleryTile"
                onClick={() => onOpen(idx)}
                type="button"
                aria-label={`Abrir foto: ${it.alt}`}
                title={it.alt}
              >
                <img className="galleryTile__img" src={it.src} alt={it.alt} loading="lazy" />
                <div className="galleryTile__shine" aria-hidden="true" />
              </button>
            );
          })}

          {/* Si la última fila queda con menos de 3, rellena con placeholders */}
          {row.items.length < 3 &&
            Array.from({ length: 3 - row.items.length }).map((_, k) => (
              <div key={`empty-${k}`} className="galleryTile is-empty" aria-hidden="true" />
            ))}
        </div>
      ))}
    </div>
  );
}
