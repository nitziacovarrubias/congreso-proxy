import bcrypt from "bcrypt";
import { prisma } from "../db/prisma.js";

const email = process.argv[2];
const password = process.argv[3];

if (!email || !password) {
    console.log("Uso: node src/scripts/createAdmin.js correo password");
    process.exit(1);
}

const run = async () => {
    const passwordHash = await bcrypt.hash(password, 10);

    const user = await prisma.user.upsert({
        where: { email },
        update: { passwordHash, role: "ADMIN" },
        create: { email, passwordHash, role: "ADMIN" },
    });

    console.log("ADMIN listo:", { id: user.id, email: user.email, role: user.role });
};

run()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
