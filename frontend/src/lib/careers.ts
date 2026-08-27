export const CAREERS = [
    { value: "Ingeniería en Sistemas Computacionales", label: "Ingeniería en Sistemas Computacionales" },
    { value: "Ingeniería Informática", label: "Ingeniería Informática" },
    { value: "Ingeniería Aeronáutica", label: "Ingeniería Aeronáutica" },
    { value: "Ingeniería Biomédica", label: "Ingeniería Biomédica" },
    { value: "Ingeniería Eléctrica", label: "Ingeniería Eléctrica" },
    { value: "Ingeniería Electrónica", label: "Ingeniería Electrónica" },
    { value: "Ingeniería en Gestión Empresarial", label: "Ingeniería en Gestión Empresarial" },
    { value: "Ingeniería Industrial", label: "Ingeniería Industrial" },
    { value: "Ingeniería Mecánica", label: "Ingeniería Mecánica" },
    { value: "Ingeniería Mecatrónica", label: "Ingeniería Mecatrónica" },
    { value: "Licenciatura en Administración", label: "Licenciatura en Administración" },
    { value: "Ingeniería Industrial (100% Inglés)", label: "Ingeniería Industrial (100% Inglés)" },
] as const;

export type CareerValue = typeof CAREERS[number]["value"];

export const AVAILABLE_SEMESTERS = [1, 3, 5, 7, 9, 11] as const;
