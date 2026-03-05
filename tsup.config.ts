import { defineConfig } from "tsup";

export default defineConfig([
  {
    entry: {
      index: "src/index.ts",
      "core/index": "src/core/index.ts",
      "builder/index": "src/builder/index.ts",
    },
    format: ["cjs", "esm"],
    dts: true,
    splitting: true,
    treeshake: true,
    clean: true,
    minify: true,
    external: ["react", "react-dom"],
    outDir: "dist",
  },
]);
