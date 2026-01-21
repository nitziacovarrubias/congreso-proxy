import React from "react";
import type { GalleryItem } from "../../data/gallery.data";

type Props = {
  items: GalleryItem[];
  onOpen: (idx: number) => void;
};

export default function GalleryGrid({ items, onOpen }: Props) {
  return (
    <div className="galleryPreviewGrid">
      {items.map((it, idx) => (
        <button
          key={it.src + idx}
          className={`galleryTile galleryTile--p${idx + 1}`}
          onClick={() => onOpen(idx)}
          type="button"
          aria-label={`Abrir foto: ${it.alt}`}
          aria-haspopup="dialog"
          title={it.alt}
        >
          <img className="galleryTile__img" src={it.src} alt={it.alt} loading="lazy" decoding="async" />
        </button>
      ))}
    </div>
  );
}
