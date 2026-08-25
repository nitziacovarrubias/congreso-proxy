// Prisma Dev asks Node for host network interfaces before starting its local
// PostgreSQL process. Some sandboxed CI hosts deny that syscall, so the
// integration harness supplies the only interface it actually needs.
const os = require("node:os");

try {
    os.networkInterfaces();
} catch {
    os.networkInterfaces = () => ({
        lo: [
            {
                address: "127.0.0.1",
                netmask: "255.0.0.0",
                family: "IPv4",
                mac: "00:00:00:00:00:00",
                internal: true,
                cidr: "127.0.0.1/8",
            },
        ],
    });
}