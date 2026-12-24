import { defineConfig } from "vite";
import tailwind from "@tailwindcss/vite";
import { copyFileSync, mkdirSync } from "node:fs";
mkdirSync("public/python", { recursive: true });
for (const f of [
  "pyodide.js",
  "pyodide.asm.js",
  "pyodide.asm.wasm",
  "pyodide-lock.json",
  "python_stdlib.zip",
])
  copyFileSync("node_modules/pyodide/" + f, "public/python/" + f);
export default defineConfig({
  plugins: [tailwind()],
  build: { chunkSizeWarningLimit: 950 },
});
