// generator/extract-classes.mjs
// Allowlist = toutes les classes présentes dans le CSS compilé (Bootstrap + itou).
import { readFileSync } from "node:fs";
import { extractCssClasses } from "./lib.mjs";

export function extractClasses(cssPath) {
  const css = readFileSync(cssPath, "utf8");
  return extractCssClasses(css);
}

// Exécution directe : node extract-classes.mjs <chemin app.css>
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("/").pop())) {
  const out = extractClasses(process.argv[2]);
  console.log(JSON.stringify({ count: out.length, classes: out }, null, 2));
}
