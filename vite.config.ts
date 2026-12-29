import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const isVercel = process.env.VERCEL === "1";

export default defineConfig({
  plugins: [react()],
  base: isVercel ? "/" : "/Kuce/",
  server: {
    proxy: {
      "/api": "http://127.0.0.1:4174",
      "/uploads": "http://127.0.0.1:4174"
    }
  },
  build: {
    outDir: "dist",
    emptyOutDir: true
  }
});
