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
    { src: alio, alt: 'Alio IT' },
    { src: aviada, alt: 'Aviada' },
    { src: cg, alt: 'CG Automatización' },
    { src: ford, alt: 'Ford' },
    { src: ieee, alt: 'IEEE RAS' },
    { src: interlogic, alt: 'Interlogic' },
    { src: intugo, alt: 'Intugo' },
    { src: necodex, alt: 'Necodex' },
    { src: pinnacle, alt: 'Pinnacle Aerospace' },
];
