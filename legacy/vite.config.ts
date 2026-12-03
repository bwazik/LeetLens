import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { generatePlugin } from "./scripts/generate/vite-plugin";

export default defineConfig({
  plugins: [react(), tailwindcss(), generatePlugin()],
});
