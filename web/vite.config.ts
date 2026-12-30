import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/auth": "http://localhost:3000",
      "/batches": "http://localhost:3000",
      "/passport": "http://localhost:3000",
    },
  },
});