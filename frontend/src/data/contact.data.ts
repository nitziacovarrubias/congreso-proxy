import type { IconType } from "react-icons";
import { SiInstagram, SiFacebook, SiTiktok } from "react-icons/si";
import { FaXTwitter } from "react-icons/fa6";
import { HiOutlineMail, HiOutlineLocationMarker } from "react-icons/hi";
import { BsWhatsapp } from "react-icons/bs";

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
        ctaHref: "#registro",
    },

    contactTitle: "Contacto",
    contactItems: [
        {
            icon: HiOutlineLocationMarker,
            label: "Auditorio de Teatro COBACH Villa del Seris",
        },
        {
            icon: HiOutlineMail,
            label: "congresoproxy@gmail.com",
            href: "mailto:congresoproxy@gmail.com",
        },
        {
            icon: BsWhatsapp,
            label: "+52 662 414 8395",
            href: "https://wa.me/526624148395",
            external: true,
        },
    ],

    socialsTitle: "Síguenos",
    socials: [
        { icon: SiInstagram, label: "Instagram", href: "https://www.instagram.com/congresoproxy/" },
        { icon: SiFacebook, label: "Facebook", href: "https://www.facebook.com/congresoproxy/" },
        { icon: FaXTwitter, label: "X", href: "https://x.com/congreso_proxy?lang=es" },
        { icon: SiTiktok, label: "TikTok", href: "#" },
    ],

    termsTitle: "Términos",
    terms: [
        { label: "Términos y condiciones", href: "#" },
        { label: "Privacidad", href: "#" },
        { label: "Política de reembolsos", href: "#" },
    ],

    bottomLeft: "© 2026 PROXY",
    bottomRight: {
        date: "26 de octubre, 2026",
        place: "Hermosillo, Sonora",
    },
    packagesTitle: "",
    packages: []
};
