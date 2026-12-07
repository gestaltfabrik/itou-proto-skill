// generator/extract-templates.mjs
// Gabarits pour BUILD, de deux sortes :
//  - fragments  : src/_sections & src/_partials (bouts d'écran)
//  - pages      : dist/layout-*.html = pages COMPLÈTES rendues (header + nav + footer réels),
//                 avec le <main> vidé → on injecte le contenu dedans.
// BUILD démarre du gabarit de page le plus proche, pas d'une page vide.
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { extractHtmlClasses, slugify } from "./lib.mjs";

function emptyMain(html) {
  return html.replace(/(<main[^>]*>)[\s\S]*?(<\/main>)/i, "$1\n      <!-- CONTENU À INJECTER -->\n    $2");
}

// Neutralise les liens absolus vers le site de PROD, restés dans les gabarits rendus :
//  - la feuille de style de prod (render-blocking, redondante avec app.css du CDN) → supprimée ;
//  - les images de prod → chemin relatif ./images/ (réécrit ensuite vers le CDN comme le reste).
function neutralizeProdHost(html) {
  return html
    .replace(/[ \t]*<link\b[^>]*href="https:\/\/emplois\.inclusion\.beta\.gouv\.fr\/static\/css\/itou\.css"[^>]*>\s*\n?/gi, "")
    .replace(/https:\/\/emplois\.inclusion\.beta\.gouv\.fr\/static\/(?:static\/)?img\//g, "./images/");
}

export function extractTemplates(srcDir, distDir) {
  const templates = [];

  // Fragments
  for (const [kind, d] of [["section", "_sections"], ["partial", "_partials"]]) {
    const dir = join(srcDir, d);
    if (!existsSync(dir)) continue;
    for (const f of readdirSync(dir).filter((x) => x.endsWith(".html")).sort()) {
      const html = readFileSync(join(dir, f), "utf8");
      const name = f.replace(/\.html$/, "");
      templates.push({ id: slugify(kind + "-" + name), kind, name, source: `src/${d}/${f}`, classesUsed: extractHtmlClasses(neutralizeProdHost(html)), html: neutralizeProdHost(html) });
    }
  }

  // Pages complètes
  if (distDir && existsSync(distDir)) {
    for (const f of readdirSync(distDir).filter((x) => /^layout-.*\.html$/.test(x)).sort()) {
      const raw = readFileSync(join(distDir, f), "utf8");
      const name = f.replace(/^layout-/, "").replace(/\.html$/, "");
      templates.push({
        id: slugify("page-" + name),
        kind: "page",
        name,
        source: `dist/${f}`,
        note: "Gabarit de page complet (header + nav + footer rendus). Réécrire les chemins d'assets `./…` vers le CDN épinglé, puis injecter le contenu à la place de `<!-- CONTENU À INJECTER -->`.",
        shell: neutralizeProdHost(emptyMain(raw)),
      });
    }
  }

  return templates;
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("/").pop())) {
  console.log(JSON.stringify(extractTemplates(join(process.argv[2], "src"), join(process.argv[2], "dist")), null, 2));
}
