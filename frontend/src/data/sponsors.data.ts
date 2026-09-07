// src/data/sponsors.data.ts
// import alio from '../assets/sponsors/alio_it.png';
import aviada from '../assets/sponsors/aviada.webp';
//import cg from '../assets/sponsors/cg_automatizacion.png';
//import ford from '../assets/sponsors/ford.png';
// import ieee from '../assets/sponsors/ieee_ras.webp';
import interlogic from '../assets/sponsors/interlogic.svg';
import intugo from '../assets/sponsors/intugo.svg';
import necodex from '../assets/sponsors/necodex.avif';
import pinnacle from '../assets/sponsors/pinnacle_aerospace.png';
import mc from '../assets/sponsors/mc.png'
import graduaciones_sonora from '../assets/sponsors/graduaciones_sonora.webp'
import compu_proveedores from '../assets/sponsors/compu_proveedores.webp'
import glovalvoip from '../assets/sponsors/global_voip.webp'

export type Sponsor = {
    id?: string;
    src: string;
    alt: string;
    href?: string;
    tier?: 'platinum' | 'gold' | 'silver';
};
export const SPONSORS: Sponsor[] = [
    {
        id: 'mc',
        src: mc,
        alt: 'MC Soluciones Industriales y Tecnológicas',
        href: 'https://www.mconline.com.mx/'
    },
    { src: aviada, alt: 'Aviada', href: 'https://aviada.mx/' },
        // { src: cg, alt: 'CG Automatización', href: 'https://www.cgautomatizacion.com/' },
    { src: compu_proveedores, alt: 'Compu Proveedores', href: 'https://www.compuproveedores.com/' },
    //{ src: ford, alt: 'Ford', href: 'https://www.fordhermosillo.mx/' },
    { id: 'globalvoip', src: glovalvoip, alt: 'Global Voip', href: 'https://globalvoip.com.mx/aboutus' },
    { src: graduaciones_sonora, alt: 'Graduaciones Sonora', href: 'https://graduacionessonora.com/' },
    { src: interlogic, alt: 'Interlogic', href: 'https://www.interlogicglobal.com/' },
    { src: intugo, alt: 'Intugo', href: 'https://intugo.co/' },
    { src: necodex, alt: 'Necodex', href: 'https://necodex.com/' },
    { src: pinnacle, alt: 'Pinnacle Aerospace', href: 'https://www.pinnacleaerospace.com/' },
];


    




