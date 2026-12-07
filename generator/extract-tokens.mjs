// generator/extract-tokens.mjs
// Valeurs légales (couleurs + espacements) depuis base/_variables.scss.
// But : alimenter la règle "pas de valeur en dur" du mode VERIFY.
import { readFileSync } from "node:fs";

export function extractTokens(variablesPath) {
  const scss = readFileSync(variablesPath, "utf8");
  const colorsByName = {};
  const lengthsByName = {};
  const re = /^\s*\$([A-Za-z0-9_-]+)\s*:\s*([^;]+);/gm;
  let m;
  while ((m = re.exec(scss)) !== null) {
    const name = m[1];
    let val = m[2].replace(/!default|!important/g, "").trim();
    if (val.includes("(")) continue; // maps / fonctions : ignorées
    if (/^#[0-9a-fA-F]{3,8}$/.test(val)) colorsByName[name] = val.toLowerCase();
    else if (/^[\d.]+(rem|px|em)$/.test(val)) lengthsByName[name] = val;
  }
  const colorsAllowed = [...new Set(Object.values(colorsByName))].sort();

  // Échelle d'espacement Bootstrap ($spacers), dérivée du $spacer de base.
  const spacerMatch = scss.match(/\$spacer\s*:\s*([\d.]+)rem/);
  const spacerRem = spacerMatch ? parseFloat(spacerMatch[1]) : 1;
  const multipliers = [0, 0.25, 0.5, 1, 1.5, 2, 3, 4, 5, 6, 8];
  const spacerScaleRem = multipliers.map((x) => +(x * spacerRem).toFixed(4) + "rem");

  return {
    colorsAllowed,
    colorsByName,
    lengthsByName,
    spacerBaseRem: spacerRem + "rem",
    spacerScaleRem,
    note: "colorsAllowed/spacerScaleRem = valeurs autorisées ; toute couleur hex ou longueur hors de ces listes dans une maquette = à signaler.",
  };
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("/").pop())) {
  console.log(JSON.stringify(extractTokens(process.argv[2]), null, 2));
}
