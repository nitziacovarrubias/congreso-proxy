import idx_0 from '../assets/img/background.webp'
import idx_1 from '../assets/img/sunlight-rays.png'
import idx_2 from '../assets/img/idx_1.webp'
import idx_3 from '../assets/img/idx_2.webp'
import idx_4 from '../assets/img/idx_3.webp'
import idx_5 from '../assets/img/idx_4.webp'
import idx_6 from '../assets/img/idx_5.webp'
import idx_7 from '../assets/img/idx_6.webp'
import idx_8 from '../assets/img/clouds.webp'

export type ParallaxItem = {
    src: string;
    speedx: number;
    speedy: number;
    distance: number;
    scale: number;
};

export const HOME_PARALLAX: ParallaxItem[] = [
    { src: idx_0, speedx: 0.3, speedy: 0.38, distance: -200, scale: 1.15 },
    { src: idx_1, speedx: 0.25, speedy: 0.32, distance: 850, scale: 1 },
    { src: idx_2, speedx: 0.125, speedy: 0.305, distance: 1100, scale: 1 },
    { src: idx_3, speedx: 0.16, speedy: 0.28, distance: 1400, scale: 1 },
    { src: idx_4, speedx: 0.1, speedy: 0.155, distance: 1700, scale: 1 },
    { src: idx_5, speedx: 0.065, speedy: 0.11, distance: 1800, scale: 1 },
    { src: idx_6, speedx: 0.135, speedy: 0.105, distance: 1900, scale: 1 },
    { src: idx_7, speedx: 0.08, speedy: 0.1, distance: 2000, scale: 1 },
    { src: idx_8, speedx: 0.059, speedy: 0.08, distance: 2300, scale: 1 },
];
