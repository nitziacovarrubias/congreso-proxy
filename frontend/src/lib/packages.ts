export function isHighSchoolPackage(slug = "") {
    return ["byte", "kilobyte"].includes(slug.toLowerCase());
}

export function packageEntitlements(packageSlug = "") {
    const slug = packageSlug.toLowerCase();
    if (slug === "byte") return { workshop: false, visit: false, exclusive: false };
    if (slug === "kilobyte") return { workshop: true, visit: false, exclusive: false };
    if (slug.includes("megabyte")) return { workshop: true, visit: true, exclusive: false };
    if (slug.includes("gigabyte")) return { workshop: true, visit: true, exclusive: true };
    return { workshop: true, visit: true, exclusive: false };
}
