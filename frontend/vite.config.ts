import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 850,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules/three/")) return "three";
          if (id.includes("node_modules/@react-three/fiber")) return "react-three";
          if (id.includes("node_modules/html5-qrcode")) return "qr-scanner";
          return undefined;
        },
      },
    },
  },
});
