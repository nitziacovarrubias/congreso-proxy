export type CountryCode = {
    iso: string;
    name: string;
    flag: string;
    dialCode: string;
    minDigits: number;
    maxDigits: number;
};

export const COUNTRY_CODES: CountryCode[] = [
    { iso: "MX", name: "México", flag: "🇲🇽", dialCode: "+52", minDigits: 10, maxDigits: 10 },
    { iso: "US", name: "Estados Unidos", flag: "🇺🇸", dialCode: "+1", minDigits: 10, maxDigits: 10 },
    { iso: "CA", name: "Canadá", flag: "🇨🇦", dialCode: "+1", minDigits: 10, maxDigits: 10 },
    { iso: "GT", name: "Guatemala", flag: "🇬🇹", dialCode: "+502", minDigits: 8, maxDigits: 8 },
    { iso: "SV", name: "El Salvador", flag: "🇸🇻", dialCode: "+503", minDigits: 8, maxDigits: 8 },
    { iso: "HN", name: "Honduras", flag: "🇭🇳", dialCode: "+504", minDigits: 8, maxDigits: 8 },
    { iso: "CR", name: "Costa Rica", flag: "🇨🇷", dialCode: "+506", minDigits: 8, maxDigits: 8 },
    { iso: "PA", name: "Panamá", flag: "🇵🇦", dialCode: "+507", minDigits: 7, maxDigits: 8 },
    { iso: "CO", name: "Colombia", flag: "🇨🇴", dialCode: "+57", minDigits: 10, maxDigits: 10 },
    { iso: "VE", name: "Venezuela", flag: "🇻🇪", dialCode: "+58", minDigits: 10, maxDigits: 10 },
    { iso: "EC", name: "Ecuador", flag: "🇪🇨", dialCode: "+593", minDigits: 9, maxDigits: 9 },
    { iso: "PE", name: "Perú", flag: "🇵🇪", dialCode: "+51", minDigits: 9, maxDigits: 9 },
    { iso: "CL", name: "Chile", flag: "🇨🇱", dialCode: "+56", minDigits: 9, maxDigits: 9 },
    { iso: "AR", name: "Argentina", flag: "🇦🇷", dialCode: "+54", minDigits: 10, maxDigits: 10 },
    { iso: "BR", name: "Brasil", flag: "🇧🇷", dialCode: "+55", minDigits: 10, maxDigits: 11 },
    { iso: "ES", name: "España", flag: "🇪🇸", dialCode: "+34", minDigits: 9, maxDigits: 9 },
];

export function countryByIso(iso: string) {
    return COUNTRY_CODES.find((country) => country.iso === iso) ?? COUNTRY_CODES[0]!;
}

export function nationalDigits(value: string, maxDigits: number) {
    return value.replace(/\D/g, "").slice(0, maxDigits);
}
