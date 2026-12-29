import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  base: "/Kuce/",
  build: {
    outDir: "dist",
    emptyOutDir: true
  }
});
