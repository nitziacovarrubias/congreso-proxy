// src/data/sponsors.data.ts
import alio from '../assets/sponsors/alio_it.png';
import aviada from '../assets/sponsors/aviada.webp';
import cg from '../assets/sponsors/cg_automatizacion.png';
import ford from '../assets/sponsors/ford.png';
import ieee from '../assets/sponsors/ieee_ras.webp';
import interlogic from '../assets/sponsors/interlogic.svg';
import intugo from '../assets/sponsors/intugo.svg';
import necodex from '../assets/sponsors/necodex.avif';
import pinnacle from '../assets/sponsors/pinnacle_aerospace.png';

export type Sponsor = {
    src: string;
    alt: string;
    href?: string;
    tier?: 'platinum' | 'gold' | 'silver'; // opcional
};

export const SPONSORS: Sponsor[] = [
    { src: alio, alt: 'Alio IT', href: 'https://www.alioit.com/' },
    { src: aviada, alt: 'Aviada', href: 'https://aviada.mx/' },
    { src: cg, alt: 'CG Automatización', href: 'https://www.cgautomatizacion.com/' },
    { src: ford, alt: 'Ford', href: 'https://www.fordhermosillo.mx/' },
    { src: ieee, alt: 'IEEE RAS', href: 'https://www.ieee-ras.org/' },
    { src: interlogic, alt: 'Interlogic', href: 'https://www.interlogicglobal.com/' },
    { src: intugo, alt: 'Intugo', href: 'https://intugo.co/' },
    { src: necodex, alt: 'Necodex', href: 'https://necodex.com/' },
    { src: pinnacle, alt: 'Pinnacle Aerospace', href: 'https://www.pinnacleaerospace.com/' },
];







