// generator/build-contracts.mjs
// Attache un mini-contrat à chaque composant (useFor / jobs / instead / never[checkedBy]),
// généré depuis les règles a11y auto-dérivées + un overlay éditorial. Puis dérive la
// decision-map (par job) et le check-coverage.
import { CHECKS } from "./check-ids.mjs";

const A11Y_MAP = {
  "btn-ico-only|aria-label": { text: "Bouton icône seule sans aria-label", checkedBy: "A11Y-BTN" },
  "ri-*|aria-hidden": { text: "Icône ri-* décorative sans aria-hidden", checkedBy: "A11Y-ICON" },
  "img|alt": { text: "Image sans attribut alt", checkedBy: "A11Y-IMG" },
};

function autoNever(c) {
  const out = [];
  for (const r of c.requiredAttributes || []) {
    const key = (r.whenClass || r.whenElement) + "|" + r.attribute;
    out.push(A11Y_MAP[key] || { text: `Manque l'attribut ${r.attribute}`, checkedBy: "no-check-yet" });
  }
  return out;
}

export function attachContracts(components, overlay = {}) {
  for (const c of components) {
    const ov = overlay[c.id] || {};
    const never = [...autoNever(c)];
    for (const n of ov.never || []) never.push(typeof n === "string" ? { text: n, checkedBy: "no-check-yet" } : n);
    const seen = new Set();
    const neverU = [];
    for (const n of never) if (!seen.has(n.text)) { seen.add(n.text); neverU.push(n); }

    const defaultUseFor = c.description
      ? [c.description.split("\n")[0].replace(/`/g, "").trim().slice(0, 140)]
      : [c.name];

    c.contract = {
      useFor: ov.useFor || defaultUseFor,
      jobs: ov.jobs || [c.name],
      instead: ov.instead || [],
      never: neverU,
    };
  }
  return components;
}

export function buildDecisionMap(components) {
  const rows = [];
  for (const c of components) {
    for (const job of c.contract.jobs) {
      rows.push({ job, component: c.title, instead: (c.contract.instead || []).join(" ; ") || "aucun" });
    }
  }
  rows.sort((a, b) => a.job.toLowerCase().localeCompare(b.job.toLowerCase()));
  return rows;
}

export function buildCheckCoverage(components) {
  const lines = [];
  let withCheck = 0;
  let total = 0;
  for (const c of components) {
    for (const n of c.contract.never) {
      total++;
      const has = n.checkedBy && n.checkedBy !== "no-check-yet" && CHECKS[n.checkedBy];
      if (has) withCheck++;
      lines.push({ component: c.title, never: n.text, checkedBy: has ? n.checkedBy : "no check yet" });
    }
  }
  return { lines, withCheck, total };
}

export function unknownChecks(components) {
  const unknown = new Set();
  for (const c of components)
    for (const n of c.contract.never)
      if (n.checkedBy && n.checkedBy !== "no-check-yet" && !CHECKS[n.checkedBy]) unknown.add(n.checkedBy);
  return [...unknown];
}
