import g1 from "../assets/gallery/1.jpg";
import g2 from "../assets/gallery/2.jpg";
import g3 from "../assets/gallery/3.jpg";
import g4 from "../assets/gallery/4.jpg";
import g5 from "../assets/gallery/5.jpg";
import g6 from "../assets/gallery/6.jpg";
import g7 from "../assets/gallery/7.jpg";
import g8 from "../assets/gallery/8.jpg";
import g9 from "../assets/gallery/9.jpg";

export type GalleryItem = {
  src: string;
  alt: string;
  span?: "wide" | "tall" | "big";
};

export const gallery: GalleryItem[] = [
  { src: g5, alt: "Congreso PROXY — última edición.", span: "big" },   // 4x2
  { src: g8, alt: "Congreso PROXY — última edición.", span: "tall" },  // 2x2 (cierra fila)

  { src: g9, alt: "Congreso PROXY — última edición." },                  // 3
  { src: g2, alt: "Congreso PROXY — última edición." },                               // 3

  { src: g3, alt: "Congreso PROXY — última edición.", span: "wide" },     // 6

  { src: g1, alt: "Equipo organizador del congreso PROXY", span: "tall" }, // 2x2
  { src: g4, alt: "Congreso PROXY — última edición.", span: "big" },            // 4x2 (cierra perfecto)

  { src: g6, alt: "Congreso PROXY — última edición.", span: "wide" },          // 6
  { src: g7, alt: "Congreso PROXY — última edición." },                  // 3
];


