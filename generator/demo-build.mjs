// scripts/demo-build.mjs
// Démo BUILD : part d'un GABARIT DE PAGE RÉEL (header + nav + footer d'itou),
// réécrit ses chemins d'assets vers le CDN épinglé (par SHA), et injecte un contenu
// assemblé depuis le catalogue. À ouvrir dans un navigateur.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, "..");
const cat = JSON.parse(readFileSync(join(repo, "catalog/components.json"), "utf8"));
const tpl = JSON.parse(readFileSync(join(repo, "catalog/templates.json"), "utf8"));
let version = "?";
let ref = "main";
try {
  const m = JSON.parse(readFileSync(join(repo, "manifest.json"), "utf8"));
  version = m.pinnedVersion || "?";
  ref = m.pinnedSha || "main"; // pas de tag fiable → SHA
} catch {}
const CDN = `https://cdn.jsdelivr.net/gh/gip-inclusion/itou-theme@${ref}/dist`;

const used = [];
const missing = [];
function story(title, storyName) {
  const t = title.toLowerCase();
  const c = cat.components.find((x) => x.title.toLowerCase() === t) || cat.components.find((x) => x.title.toLowerCase().includes(t));
  if (!c) { missing.push(title); return `<!-- composant introuvable : ${title} -->`; }
  let s = storyName ? c.stories.find((x) => x.story === storyName && x.html) : null;
  if (!s) s = c.stories.find((x) => x.html);
  used.push(c.title + (s ? " › " + s.story : ""));
  return s ? s.html : `<!-- pas de snippet : ${title} -->`;
}

function pageShell(nameIncludes) {
  return tpl.templates.find((t) => t.kind === "page" && t.name.toLowerCase().includes(nameIncludes.toLowerCase())) || null;
}
const neutralizeProdHost = (html) => html
  .replace(/[ \t]*<link\b[^>]*href="https:\/\/emplois\.inclusion\.beta\.gouv\.fr\/static\/css\/itou\.css"[^>]*>\s*\n?/gi, "")
  .replace(/https:\/\/emplois\.inclusion\.beta\.gouv\.fr\/static\/(?:static\/)?img\//g, "./images/");
const rewriteAssets = (html) => neutralizeProdHost(html).replace(/(src|href)="\.\/(stylesheets|javascripts|images|fonts)\//g, `$1="${CDN}/$2/`);

function buildFromPage(nameIncludes, content) {
  const p = pageShell(nameIncludes);
  if (!p) { missing.push("page:" + nameIncludes); return `<!-- gabarit de page introuvable : ${nameIncludes} -->`; }
  used.push("page:" + p.name);
  const wrapped = "<!-- BUILD:START -->\n" + content + "\n      <!-- BUILD:END -->";
  return rewriteAssets(p.shell).replace("<!-- CONTENU À INJECTER -->", wrapped);
}

// 1) Tableau de bord : injecté dans le vrai gabarit "authenticated-dashboard"
const dashboardContent = `
      <div class="container py-4">
        <h1 class="mb-4">Tableau de bord</h1>
        ${story("Components/Alerts")}
        <h2 class="h5 mt-4 mb-3">Vos indicateurs</h2>
        <div class="row">
          <div class="col-md-6 col-xl-4 mb-4">${story("Components/Box Dashboard")}</div>
          <div class="col-md-6 col-xl-4 mb-4">${story("Components/Box Results")}</div>
          <div class="col-md-6 col-xl-4 mb-4">${story("Components/Box Summary")}</div>
        </div>
        <h2 class="h5 mt-4 mb-3">Actions rapides</h2>
        <div class="mt-2">${story("Forms/Buttons", "AllVersions")}</div>
      </div>`;

// 2) Formulaire : injecté dans le vrai gabarit "authenticated-form"
const formContent = `
      <div class="container py-4">
        <h1 class="mb-4">Formulaire de candidature</h1>
        ${story("Components/Form")}
        <div class="mt-4">${story("Forms/Input Select Textarea")}</div>
        <div class="mt-4">${story("Forms/Checkbox")}</div>
        <div class="mt-4">${story("Forms/Buttons", "Default")}</div>
      </div>`;

mkdirSync(join(repo, "demos"), { recursive: true });
writeFileSync(join(repo, "demos/dashboard.html"), buildFromPage("authenticated-dashboard", dashboardContent));
writeFileSync(join(repo, "demos/form.html"), buildFromPage("authenticated-form", formContent));

console.log("Démos écrites : demos/dashboard.html, demos/form.html");
console.log("CDN (assets) :", CDN);
console.log("Utilisés :\n  - " + used.join("\n  - "));
if (missing.length) console.log("⚠ introuvables : " + missing.join(", "));
