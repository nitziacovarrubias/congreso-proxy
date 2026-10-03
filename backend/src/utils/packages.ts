import { AppError } from "./errors.js";

export function isHighSchoolPackage(slug: string) {
    return ["byte", "kilobyte"].includes(slug.toLowerCase());
}

export function validatePackageAcademicLevel(slug: string, data: {
    isStudent: boolean; academicLevel: string; isITHStudent: boolean;
}) {
    if (isHighSchoolPackage(slug) && (!data.isStudent || data.academicLevel !== "HIGH_SCHOOL" || data.isITHStudent)) {
        throw new AppError(400, "HIGH_SCHOOL_PACKAGE_REQUIRED", "BYTE y KILOBYTE son exclusivos para estudiantes de preparatoria.");
    }
    if (!isHighSchoolPackage(slug) && data.isStudent && data.academicLevel === "HIGH_SCHOOL") {
        throw new AppError(400, "HIGH_SCHOOL_PACKAGE_REQUIRED", "Selecciona BYTE o KILOBYTE para estudiantes de preparatoria.");
    }
}
