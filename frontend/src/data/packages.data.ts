export type PackageFeature = {
    text: string;
    highlight?: boolean;
};

export type Package = {
    name: string;
    price: number;
    deposit: number | null;
    audience?: "UNIVERSITY" | "HIGH_SCHOOL";
    tagline: string;
    features: PackageFeature[];
    cta: string;
    accent: "byte" | "kilobyte" | "megabyte" | "gigabyte" | "terabyte" | "petabyte";
    badge?: string;
    featured?: boolean;
    premium?: boolean;
    soldOut?: boolean;
};

export const PACKAGES: Package[] = [
    {
        name: "BYTE", price: 400, deposit: null, audience: "HIGH_SCHOOL",
        tagline: "Acceso a conferencias para preparatoria.",
        features: [{ text: "Acceso a Conferencias" }],
        cta: "Elegir BYTE", accent: "byte",
    },
    {
        name: "KILOBYTE", price: 500, deposit: null, audience: "HIGH_SCHOOL",
        tagline: "Conferencias y un taller a elección.",
        features: [{ text: "Acceso a Conferencias" }, { text: "Un taller a elección" }],
        cta: "Elegir KILOBYTE", accent: "kilobyte",
    },
    {
        name: "MEGABYTE",
        price: 600,
        deposit: 400,
        tagline: "Acceso completo a la experiencia del Congreso PROXY.",
        features: [
            { text: "Acceso a Conferencias" },
            { text: "Acceso a Talleres" },
            { text: "Acceso a Visitas Industriales" },
            { text: "Acceso a Eventos Sociales" },
            { text: "Constancia de participación" },
        ],
        cta: "Elegir MEGABYTE",
        accent: "megabyte",
    },

    {
        name: "GIGABYTE",
        price: 950,
        deposit: 400,
        tagline: "Conferencias y una actividad especializada.",
        features: [
            { text: "Acceso a Conferencias" },
            { text: "Taller / Visita Industrial" },
            { text: "Constancia de participación" },
        ],
        cta: "Elegir GIGABYTE",
        accent: "gigabyte",
        soldOut: true,
    },

    {
        name: "TERABYTE",
        price: 1125,
        deposit: 600,
        tagline: "Una experiencia PROXY más completa.",
        features: [
            { text: "Acceso a Conferencias" },
            { text: "Talleres" },
            { text: "Visita Industrial" },
            { text: "Eventos sociales" },
            { text: "Kit de bienvenida", highlight: true },
            { text: "Constancia de participación" },
        ],
        cta: "Elegir TERABYTE",
        accent: "terabyte",
        soldOut: true,
    },

    {
        name: "PETABYTE",
        price: 1270,
        deposit: 600,
        tagline: "La experiencia completa del Congreso PROXY.",
        features: [
            { text: "Acceso a Conferencias" },
            { text: "Talleres" },
            { text: "Visita Industrial" },
            { text: "Eventos sociales" },
            { text: "Kit DELUXE", highlight: true },
            { text: "Constancia de participación" },
        ],
        cta: "Elegir PETABYTE",
        accent: "petabyte",
        premium: true,
        soldOut: true,
    },
];
