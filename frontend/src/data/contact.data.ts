import type { IconType } from "react-icons";
import { SiInstagram, SiFacebook } from "react-icons/si";
import { HiOutlineMail, HiOutlineLocationMarker } from "react-icons/hi";

export type FooterLink = {
    label: string;
    href: string;
    external?: boolean;
};

export type FooterContactItem = {
    icon: IconType;
    label: string;
    href?: string;
    external?: boolean;
};

export type FooterSocial = {
    icon: IconType;
    label: string;
    href: string;
};

export type FooterPackage = {
    name: string;
    price: string;
};

export type ContactFooterData = {
    brand: {
        logoSrc: string;
        name: string;
        description: string;
        ctaLabel: string;
        ctaHref: string;
    };

    contactTitle: string;
    contactItems: FooterContactItem[];

    socialsTitle: string;
    socials: FooterSocial[];

    packagesTitle: string;
    packages: FooterPackage[];

    termsTitle: string;
    terms: FooterLink[];

    bottomLeft: string;
    bottomRight: {
        date: string;
        place: string;
    };
};

export const contactFooterData: ContactFooterData = {
    brand: {
        logoSrc: "/logo.png",
        name: "CONGRESO PROXY",
        description: "Información oficial de la edición actual y canales de contacto.",
        ctaLabel: "Registrarse",
        ctaHref: "/registro",
    },

    contactTitle: "Contacto",
    contactItems: [
        {
            icon: HiOutlineLocationMarker,
            label: "Auditorio de Teatro COBACH Villa del Seris",
        },
        {
            icon: HiOutlineMail,
            label: "congreso.proxy@hermosillo.tecnm.mx",
            href: "mailto:congreso.proxy@hermosillo.tecnm.mx",
        },
    ],

    socialsTitle: "Síguenos",
    socials: [
        { icon: SiInstagram, label: "Instagram", href: "https://www.instagram.com/congresoproxy/" },
        { icon: SiFacebook, label: "Facebook", href: "https://www.facebook.com/profile.php?id=61588147266501/" },
    ],

    termsTitle: "Términos",
    terms: [
        { label: "Términos y condiciones", href: "/legal#terminos" },
        { label: "Privacidad", href: "/legal#privacidad" },
        { label: "Política de reembolsos", href: "/legal#reembolsos" },
    ],

    bottomLeft: "© 2026 PROXY",
    bottomRight: {
        date: "26 de octubre, 2026",
        place: "Hermosillo, Sonora",
    },
    packagesTitle: "",
    packages: []
};
