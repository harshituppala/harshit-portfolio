import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig({
  plugins: [react()],
  build: {
    target: "es2020",
    // Kelp's clifftop is the front page. The Cape Spear portfolio is /portfolio.
    rollupOptions: {
      input: {
        kelp: "index.html",
        portfolio: "portfolio/index.html",
      },
    },
  },
});
