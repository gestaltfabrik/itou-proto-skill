#!/usr/bin/env node
// Résumé lisible des changements du catalogue (working tree vs HEAD) → Markdown sur stdout.
// Utilisé par le workflow poll-upstream pour le corps de la PR. Node pur, zéro dépendance.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const old = (f) => {
  try { return JSON.parse(execFileSync("git", ["show", `HEAD:${f}`], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] })); }
  catch { return null; }
};
const cur = (f) => { try { return JSON.parse(readFileSync(f, "utf8")); } catch { return null; } };
const strip = ({ meta, ...rest }) => rest; // ignore generatedAt
const stable = (o) => JSON.stringify(o);

function diffById(a, b, key = "id", label = (x) => x.title || x.name || x[key]) {
  const A = new Map((a || []).map((x) => [x[key], x]));
  const B = new Map((b || []).map((x) => [x[key], x]));
  const added = [...B.keys()].filter((k) => !A.has(k)).map((k) => label(B.get(k)));
  const removed = [...A.keys()].filter((k) => !B.has(k)).map((k) => label(A.get(k)));
  const changed = [...B.keys()].filter((k) => A.has(k) && stable(A.get(k)) !== stable(B.get(k))).map((k) => label(B.get(k)));
  return { added, removed, changed };
}
const list = (title, items) => items.length ? `**${title} (${items.length})**\n${items.map((i) => `- \`${i}\``).join("\n")}\n\n` : "";
const set = (a, b) => ({ added: b.filter((x) => !a.includes(x)), removed: a.filter((x) => !b.includes(x)) });

let out = "";
const oc = old("catalog/components.json"), nc = cur("catalog/components.json");
if (oc && nc) {
  const d = diffById(oc.components, nc.components);
  out += "### Composants\n\n" + (list("Ajoutés", d.added) + list("Supprimés", d.removed) + list("Modifiés", d.changed) || "_Aucun changement._\n\n");
}
const ot = old("catalog/templates.json"), nt = cur("catalog/templates.json");
if (ot && nt) {
  const d = diffById(ot.templates, nt.templates);
  const s = list("Ajoutés", d.added) + list("Supprimés", d.removed) + list("Modifiés", d.changed);
  if (s) out += "### Gabarits\n\n" + s;
}
const ol = old("catalog/legal-classes.json"), nl = cur("catalog/legal-classes.json");
if (ol && nl) {
  const d = set(ol.classes, nl.classes);
  if (d.added.length || d.removed.length) {
    out += `### Classes CSS autorisées\n\n+${d.added.length} / −${d.removed.length}\n\n`;
    const show = (t, a) => a.length ? `<details><summary>${t} (${a.length})</summary>\n\n${a.slice(0, 200).map((c) => `\`${c}\``).join(", ")}${a.length > 200 ? ", …" : ""}\n\n</details>\n\n` : "";
    out += show("Ajoutées", d.added) + show("Supprimées", d.removed);
  }
}
for (const f of ["legal-values.json", "decision-map.json", "rules.json"]) {
  const o = old(`catalog/${f}`), n = cur(`catalog/${f}`);
  if (o && n && stable(strip(o)) !== stable(strip(n))) out += `- \`${f}\` modifié\n`;
}
process.stdout.write(out || "_Aucun changement de contenu détecté (hors métadonnées)._\n");
