import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    // Debe coincidir con CORS_ORIGIN del backend.
    port: 5173,
    strictPort: true,
  },
});
