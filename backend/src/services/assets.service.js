import fs from "fs/promises";
import path from "path";

export async function fileToDataUri(relativePath) {
    const abs = path.resolve(relativePath);
    const file = await fs.readFile(abs);
    const ext = path.extname(abs).toLowerCase();
    const mime =
        ext === ".png" ? "image/png" :
            ext === ".jpg" || ext === ".jpeg" ? "image/jpeg" :
                ext === ".svg" ? "image/svg+xml" :
                    "application/octet-stream";

    return `data:${mime};base64,${file.toString("base64")}`;
}
