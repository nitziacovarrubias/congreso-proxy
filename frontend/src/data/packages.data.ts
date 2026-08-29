export type PackageFeature = {
    text: string;
    highlight?: boolean;
};

export type Package = {
    name: string;
    price: number;
    deposit: number;
    tagline: string;
    features: PackageFeature[];
    cta: string;
    accent: "megabyte" | "gigabyte" | "terabyte" | "petabyte";
    badge?: string;
    featured?: boolean;
    premium?: boolean;
};

export const PACKAGES: Package[] = [
    {
        name: "MEGABYTE",
        price: 700,
        deposit: 400,
        tagline: "Acceso esencial al Congreso PROXY.",
        features: [
            { text: "Acceso a Conferencias" },
        ],
        cta: "Elegir MEGABYTE",
        accent: "megabyte",
    },

    {
        name: "GIGABYTE",
        price: 900,
        deposit: 400,
        tagline: "Conferencias y una actividad especializada.",
        features: [
            { text: "Acceso a Conferencias" },
            { text: "Taller / Visita Industrial" },
        ],
        cta: "Elegir GIGABYTE",
        accent: "gigabyte",
    },
    {
        name: "TERABYTE",
        price: 980,
        deposit: 600,
        tagline: "Una experiencia PROXY más completa.",
        features: [
            { text: "Acceso a Conferencias" },
            { text: "Talleres" },
            { text: "Visita Industrial" },
            { text: "Eventos sociales" },
            { text: "Kit de bienvenida", highlight: true },
        ],
        cta: "Elegir TERABYTE",
        accent: "terabyte",
    },

    {
        name: "PETABYTE",
        price: 1150,
        deposit: 600,
        tagline: "La experiencia completa del Congreso PROXY.",
        features: [
            { text: "Acceso a Conferencias" },
            { text: "Talleres" },
            { text: "Visita Industrial" },
            { text: "Eventos sociales" },
            { text: "Kit DELUXE", highlight: true },
        ],
        cta: "Elegir PETABYTE",
        accent: "petabyte",
        premium: true,
    },
];