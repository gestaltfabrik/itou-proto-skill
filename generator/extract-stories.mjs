// generator/extract-stories.mjs
// Catalogue de composants dérivé des stories Storybook d'itou-theme = SOURCE DE VÉRITÉ vivante.
// Les stories sont du JS autonome (aucun import dans ce repo) : on les évalue avec le loader ESM
// natif de Node (via data: URL) pour récupérer le HTML réellement rendu, sans navigateur, sans
// build Storybook, sans binaire natif (ce qui tombe bien : la VM ne peut pas exécuter les binaires
// natifs installés sous macOS). En CI Linux ou sur un Mac avec `npm ci`, la même approche marche.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { extractHtmlClasses, slugify } from "./lib.mjs";

function deriveA11y(html) {
  const rules = [];
  if (/\bbtn-ico-only\b/.test(html)) rules.push({ whenClass: "btn-ico-only", attribute: "aria-label" });
  if (/<img\b/.test(html)) rules.push({ whenElement: "img", attribute: "alt" });
  if (/\bri-[\w-]+/.test(html)) rules.push({ whenClass: "ri-*", attribute: "aria-hidden" });
  return rules;
}

export async function extractStories(storiesDir) {
  const files = readdirSync(storiesDir).filter((f) => f.endsWith(".stories.js")).sort();
  const components = [];
  const warnings = [];

  for (const file of files) {
    const code = readFileSync(join(storiesDir, file), "utf8");
    if (/^\s*import\s/m.test(code)) {
      warnings.push(`${file}: contient des imports → non évaluable en inline (à traiter via import fichier sur Mac/CI)`);
      continue;
    }
    let mod;
    try {
      const url = "data:text/javascript;base64," + Buffer.from(code).toString("base64");
      mod = await import(url);
    } catch (e) {
      warnings.push(`${file}: import échoué : ${e.message}`);
      continue;
    }
    const meta = mod.default || {};
    const title = meta.title || file.replace(/\.stories\.js$/, "");
    const parts = title.split("/").map((p) => p.trim());
    const group = parts.length > 1 ? parts[0] : "Divers";
    const name = parts[parts.length - 1];
    const description = meta.parameters?.docs?.description?.component || "";

    const argTypes = {};
    for (const [k, v] of Object.entries(meta.argTypes || {})) {
      if (v && Array.isArray(v.options)) argTypes[k] = v.options;
    }
    const metaArgs = meta.args || {};

    const stories = [];
    for (const [exp, s] of Object.entries(mod)) {
      if (exp === "default" || !s || typeof s !== "object") continue;
      const fn =
        typeof s.render === "function" ? s.render : typeof meta.render === "function" ? meta.render : null;
      let html = "";
      if (fn) {
        try {
          html = String(fn({ ...metaArgs, ...(s.args || {}) }) ?? "").trim();
        } catch (e) {
          warnings.push(`${file} › ${exp}: render a échoué : ${e.message}`);
        }
      } else {
        warnings.push(`${file} › ${exp}: aucune fonction render`);
      }
      stories.push({
        story: exp,
        html,
        classesUsed: extractHtmlClasses(html),
        requiredAttributes: deriveA11y(html),
      });
    }

    const allHtml = stories.map((s) => s.html).join("\n");
    components.push({
      id: slugify(title),
      title,
      group,
      name,
      description,
      argTypes,
      classesUsed: extractHtmlClasses(allHtml),
      requiredAttributes: deriveA11y(allHtml),
      stories,
    });
  }

  return { components, warnings, fileCount: files.length };
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("/").pop())) {
  const { components, warnings } = await extractStories(process.argv[2]);
  console.log(JSON.stringify({ components, warnings }, null, 2));
}
