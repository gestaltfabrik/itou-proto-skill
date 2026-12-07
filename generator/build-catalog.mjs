// generator/build-catalog.mjs
// Orchestration : lit itou-theme (SOURCE DE VÉRITÉ) → écrit catalog/ + manifest.json.
//   - composants  ← src/stories/*.stories.js  (stories évaluées en Node)
//   - allowlist   ← dist/stylesheets/app.css   (CSS compilé)
//   - valeurs     ← src/stylesheets/base/_variables.scss
//   - éditorial   ← ../principes/*.md          (couche maintenue à la main, pour llms.txt)
// Sans dépendance externe. Valide le catalogue et contrôle la couverture.
import { writeFileSync, mkdirSync, readFileSync, existsSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, resolve, join } from "node:path";
import { extractStories } from "./extract-stories.mjs";
import { extractTokens } from "./extract-tokens.mjs";
import { extractClasses } from "./extract-classes.mjs";
import { extractTemplates } from "./extract-templates.mjs";
import { attachContracts, buildDecisionMap, buildCheckCoverage, unknownChecks } from "./build-contracts.mjs";
import { CHECKS } from "./check-ids.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, "..");
const SRC = process.env.ITOU_SRC || resolve(repoRoot, "../itou-theme");
const EDITORIAL = process.env.ITOU_EDITORIAL || resolve(repoRoot, "principes");
const OUT = process.env.OUT_DIR || resolve(repoRoot, "catalog");

const cssPath = join(SRC, "dist/stylesheets/app.css");
const varsPath = join(SRC, "src/stylesheets/base/_variables.scss");
const storiesDir = join(SRC, "src/stories");

const sha256 = (p) => createHash("sha256").update(readFileSync(p)).digest("hex");
const pkgVersion = () => {
  try {
    return JSON.parse(readFileSync(join(SRC, "package.json"), "utf8")).version;
  } catch {
    return null;
  }
};
const gitSha = () => {
  try {
    return execSync("git rev-parse HEAD", { cwd: SRC }).toString().trim();
  } catch {
    return null;
  }
};
const gitPathSha = (p) => {
  try {
    return execSync(`git log -1 --format=%H -- ${p}`, { cwd: SRC }).toString().trim() || null;
  } catch {
    return null;
  }
};
const slug = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const fail = (msg) => {
  console.error("✗ " + msg);
  process.exit(1);
};

for (const [label, p] of [["CSS compilé", cssPath], ["variables", varsPath], ["dossier stories", storiesDir]]) {
  if (!existsSync(p)) fail(`Source introuvable (${label}) : ${p}`);
}

mkdirSync(OUT, { recursive: true });
const now = new Date().toISOString();
const version = pkgVersion();
const sha = gitSha();

// 1) Allowlist de classes (CSS compilé)
const classes = extractClasses(cssPath);
writeFileSync(
  join(OUT, "legal-classes.json"),
  JSON.stringify({ meta: { source: "dist/stylesheets/app.css", generatedAt: now }, count: classes.length, classes }, null, 2)
);

// 2) Valeurs légales (tokens)
const tokens = extractTokens(varsPath);
writeFileSync(
  join(OUT, "legal-values.json"),
  JSON.stringify({ meta: { source: "src/stylesheets/base/_variables.scss", generatedAt: now }, ...tokens }, null, 2)
);

// 3) Composants (stories) + contrats + templates
const { components, warnings, fileCount } = await extractStories(storiesDir);
let overlay = {};
const overlayPath = join(EDITORIAL, "contracts-overlay.json");
if (existsSync(overlayPath)) {
  try {
    overlay = JSON.parse(readFileSync(overlayPath, "utf8"));
    delete overlay._README;
  } catch (e) {
    warnings.push("contracts-overlay.json illisible : " + e.message);
  }
}
attachContracts(components, overlay);
const templates = extractTemplates(join(SRC, "src"), join(SRC, "dist"));
const groupMap = new Map();
for (const c of components) groupMap.set(c.group, (groupMap.get(c.group) || 0) + 1);
const categories = [...groupMap.entries()].map(([name, count]) => ({ name, slug: slug(name), count }));
const catalog = {
  meta: {
    source: "gip-inclusion/itou-theme",
    version,
    sourceSha: sha,
    generatedAt: now,
    docSource: "itou-theme/src/stories/*.stories.js",
  },
  categories,
  components,
};
writeFileSync(join(OUT, "components.json"), JSON.stringify(catalog, null, 2));

// 3b) decision-map, check-coverage, templates, rules
const mapRows = buildDecisionMap(components);
writeFileSync(join(OUT, "decision-map.json"), JSON.stringify({ meta: { generatedAt: now }, rows: mapRows }, null, 2));
writeFileSync(
  join(OUT, "decision-map.md"),
  [
    "# Decision map : quel composant pour quel job",
    "",
    "> Généré depuis les contrats (`useFor` / `jobs` / `never`). Ne pas éditer à la main.",
    "",
    "| Job | Composant | Instead |",
    "|-----|-----------|---------|",
    ...mapRows.map((r) => `| ${r.job} | ${r.component} | ${r.instead} |`),
    "",
  ].join("\n")
);
const cov = buildCheckCoverage(components);
writeFileSync(
  join(OUT, "check-coverage.md"),
  [
    "# Couverture des checks",
    "",
    `> ${cov.withCheck} / ${cov.total} interdits (\`never\`) ont un check automatique.`,
    "",
    "| Composant | Never | Checked by |",
    "|-----------|-------|------------|",
    ...cov.lines.map((l) => `| ${l.component} | ${l.never} | ${l.checkedBy} |`),
    "",
  ].join("\n")
);
writeFileSync(
  join(OUT, "templates.json"),
  JSON.stringify({ meta: { source: "itou-theme/src/_sections + _partials", generatedAt: now }, count: templates.length, templates }, null, 2)
);
writeFileSync(
  join(OUT, "rules.json"),
  JSON.stringify({ meta: { generatedAt: now }, checks: CHECKS, note: "Référentiel de check IDs partagé par les contrats et le mode VERIFY." }, null, 2)
);

// 4) llms.txt
const editorialFiles = existsSync(EDITORIAL)
  ? readdirSync(EDITORIAL).filter((f) => f.endsWith(".md")).sort()
  : [];
const llms = [
  "# itou-theme : design system (pour agents IA)",
  "",
  `> Thème UI (Bootstrap 5.3) de la plateforme Les emplois de l'inclusion. Version ${version || "?"} (SHA ${sha ? sha.slice(0, 7) : "?"}). Catalogue généré automatiquement depuis les stories Storybook d'itou-theme, à utiliser pour construire ET vérifier des maquettes conformes.`,
  "",
  "## Catalogue généré (source de vérité : itou-theme)",
  "- [components.json](./components.json) : composants dérivés des stories (HTML rendu, classes, a11y, argTypes)",
  "- [legal-classes.json](./legal-classes.json) : allowlist complète des classes (CSS compilé)",
  "- [legal-values.json](./legal-values.json) : couleurs et espacements autorisés",
  "- [decision-map.md](./decision-map.md) : quel composant pour quel job (+ Instead)",
  "- [templates.json](./templates.json) : gabarits d'écran (sections/partials) pour démarrer un build",
  "- [rules.json](./rules.json) : référentiel des check IDs (contrats ↔ vérif)",
  "",
  "## Couche éditoriale (maintenue à la main, nôtre)",
  ...editorialFiles.map((f) => `- [${f}](../principes/${f})`),
  "",
].join("\n");
writeFileSync(join(OUT, "llms.txt"), llms);

// 5) manifest.json (préserve installedAt)
const manifestPath = resolve(repoRoot, "manifest.json");
let installedAt = now;
if (existsSync(manifestPath)) {
  try {
    installedAt = JSON.parse(readFileSync(manifestPath, "utf8")).installedAt || now;
  } catch {}
}
writeFileSync(
  manifestPath,
  JSON.stringify(
    {
      source: "https://github.com/gip-inclusion/itou-theme",
      pinnedVersion: version,
      pinnedSha: sha,
      watched: { "src/stylesheets": gitPathSha("src/stylesheets"), "src/stories": gitPathSha("src/stories") },
      installedAt,
      lastCheckedAt: now,
      lastUpdatedAt: now,
      docHashes: {
        "components.json": sha256(join(OUT, "components.json")),
        "legal-classes.json": sha256(join(OUT, "legal-classes.json")),
        "legal-values.json": sha256(join(OUT, "legal-values.json")),
      },
    },
    null,
    2
  )
);

// 6) Validation + couverture
const errors = [];
if (typeof catalog.meta !== "object") errors.push("meta manquant");
if (!Array.isArray(catalog.categories)) errors.push("categories non-array");
if (!Array.isArray(catalog.components)) errors.push("components non-array");
for (const [i, c] of components.entries()) {
  for (const k of ["id", "title", "group", "name"]) if (typeof c[k] !== "string") errors.push(`components[${i}].${k}`);
  if (!Array.isArray(c.stories)) errors.push(`components[${i}].stories`);
}
const totalStories = components.reduce((n, c) => n + c.stories.length, 0);
const withHtml = components.reduce((n, c) => n + c.stories.filter((s) => s.html).length, 0);

console.log("── Génération du catalogue itou-theme ──");
console.log(`source       : ${SRC}`);
console.log(`version/SHA  : ${version || "?"} / ${sha ? sha.slice(0, 7) : "?"}`);
console.log(`classes (allowlist) : ${classes.length}`);
console.log(`couleurs autorisées : ${tokens.colorsAllowed.length}`);
console.log(`fichiers stories    : ${fileCount}`);
console.log(`composants          : ${components.length} / ${fileCount}`);
console.log(`groupes             : ${categories.length} (${categories.map((c) => c.name + ":" + c.count).join(", ")})`);
console.log(`stories (total)     : ${totalStories}, avec HTML : ${withHtml}/${totalStories}`);
console.log(`templates           : ${templates.length} (sections + partials)`);
console.log(`decision-map        : ${mapRows.length} lignes | check-coverage : ${cov.withCheck}/${cov.total} avec check`);
console.log(`éditorial lié       : ${editorialFiles.join(", ") || "(aucun)"}`);
console.log(`écrits dans         : ${OUT}`);
const unk = unknownChecks(components);
if (unk.length) warnings.push("check IDs inconnus (absents de rules.json) : " + unk.join(", "));
if (warnings.length) {
  console.log(`\n⚠ ${warnings.length} avertissement(s) :`);
  for (const w of warnings.slice(0, 15)) console.log("   - " + w);
  if (warnings.length > 15) console.log(`   … (+${warnings.length - 15})`);
}

if (errors.length) {
  console.error("\n✗ Catalogue NON conforme au schéma :");
  for (const e of errors) console.error("   - " + e);
  process.exit(1);
}
if (components.length !== fileCount) {
  console.error(`\n✗ Couverture : ${components.length} composants ≠ ${fileCount} fichiers stories (voir avertissements).`);
  process.exit(1);
}
console.log(`\n✓ Catalogue conforme : ${components.length}/${fileCount} composants, ${withHtml}/${totalStories} stories avec HTML.`);
