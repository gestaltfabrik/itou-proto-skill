// verify/verify.mjs
// Orchestrateur de la vérification (mode VERIFY). Charge l'allowlist + le référentiel de
// checks, lance le lint statique sur chaque fichier HTML, tente la couche axe (si navigateur),
// imprime un score % et des échecs nommés (ID + règle), et SORT EN ÉCHEC si non conforme.
//
// Usage : node verify/verify.mjs demos/dashboard.html [autres.html] [--min 100] [--no-axe]
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve, join } from "node:path";
import { lint } from "./lint.mjs";
import { runAxe } from "./run-axe.mjs";
import { applyFixes } from "./fix.mjs";
import { CHECKS } from "../generator/check-ids.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, "..");

const args = process.argv.slice(2);
let min = 100;
let useAxe = true;
let fix = false;
const files = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--min") min = Number(args[++i]);
  else if (args[i] === "--no-axe") useAxe = false;
  else if (args[i] === "--fix") fix = true;
  else files.push(args[i]);
}
if (!files.length) {
  console.error("Usage : node verify/verify.mjs <fichier.html> […] [--min 100] [--no-axe]");
  process.exit(2);
}

const legalClasses = new Set(JSON.parse(readFileSync(join(repo, "catalog/legal-classes.json"), "utf8")).classes);
const desc = (id) => (CHECKS[id] ? CHECKS[id].desc : id);

let worst = 100;
let anyAxeViolation = false;

for (const f of files) {
  const path = resolve(process.cwd(), f);
  let html;
  try {
    html = readFileSync(path, "utf8");
  } catch (e) {
    console.error(`✗ ${f} : illisible (${e.message})`);
    worst = 0;
    continue;
  }

  // --fix : corrections auto sûres (sur la zone agent uniquement), puis on re-vérifie le résultat
  if (fix) {
    const zoneRe = /<!--\s*BUILD:START\s*-->([\s\S]*?)<!--\s*BUILD:END\s*-->/i;
    const m = html.match(zoneRe);
    const target = m ? m[1] : html;
    const { html: fixedZone, changes } = applyFixes(target);
    if (changes.length) {
      html = m ? html.replace(m[0], m[0].replace(m[1], fixedZone)) : fixedZone;
      try { writeFileSync(path, html); } catch (e) { console.error(`   (échec écriture auto-fix : ${e.message})`); }
      console.log(`\n⚒ ${f} : ${changes.length} correction(s) auto appliquée(s) :`);
      for (const c of changes) console.log(`       · ${c}`);
    }
  }

  const r = lint(html, { legalClasses });
  worst = Math.min(worst, r.score);

  const mark = r.score >= min ? "✓" : "✗";
  console.log(`\n${mark} ${f} : score ${r.score}% (${r.passed}/${r.applied} checks)`);
  for (const c of r.results) {
    if (!c.applies || c.passed) continue;
    console.log(`${c.advisory ? "   ⚠ (advisory)" : "   ✗"} ${c.id} : ${desc(c.id)}`);
    for (const d of c.failures) console.log(`       · ${d}`);
  }

  if (useAxe) {
    const axe = await runAxe(path);
    if (axe.skipped) {
      console.log(`   ⓘ axe (contraste/a11y de rendu) non exécuté : ${axe.reason} → à lancer sur Mac/CI`);
    } else if (!axe.passed) {
      anyAxeViolation = true;
      console.log(`   ✗ axe, ${axe.violations.length} violation(s) :`);
      for (const v of axe.violations.slice(0, 12)) console.log(`       · ${v.id} (${v.impact || "?"}, ${v.nodes} nœud(s)) : ${v.help}`);
    } else {
      console.log("   ✓ axe : aucune violation");
    }
  }
}

console.log("");
if (worst < min || anyAxeViolation) {
  console.error(`✗ VERIFY en échec : score minimum ${worst}% < ${min}%${anyAxeViolation ? " et/ou violations axe" : ""}. Ne pas livrer l'artefact, corriger puis relancer.`);
  process.exit(1);
}
console.log(`✓ VERIFY ok : tous les fichiers ≥ ${min}%. Livraison autorisée.`);
