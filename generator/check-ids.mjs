// generator/check-ids.mjs
// Référentiel unique des check IDs : partagé par les contrats (champ `checkedBy`),
// la decision-map, le check-coverage et le mode VERIFY.
// Mappé sur NOS outils (allowlist + stylelint + axe).
export const CHECKS = {
  "CLS-01": { desc: "N'utilise que des classes du design system (allowlist)", tool: "allowlist" },
  "CMP-03": { desc: "Toute partie hors-catalogue (data-new) porte data-job et data-why", tool: "allowlist" },
  "CMP-04": { desc: "Pas de restyle inline (style=) d'un composant du catalogue", tool: "allowlist + stylelint" },
  "COL-01": { desc: "Pas de couleur littérale (hex/rgb/hsl/nommée) en dur", tool: "stylelint + legal-values" },
  "VAL-01": { desc: "Pas de couleur / espacement en dur hors tokens", tool: "stylelint + legal-values" },
  "TOK-01": { desc: "Toute var(--x) référence un token défini", tool: "stylelint" },
  "A11Y-BTN": { desc: "Bouton icône seule : attribut aria-label présent", tool: "allowlist + axe" },
  "A11Y-ICON": { desc: "Icône ri-* décorative : attribut aria-hidden présent", tool: "allowlist" },
  "A11Y-IMG": { desc: "Image : attribut alt présent", tool: "axe" },
  "FIELD-01": { desc: "Tout champ de formulaire a un label associé", tool: "axe" },
  "BTN-02": { desc: "Tout bouton a un nom accessible", tool: "axe" },
  "COL-03": { desc: "Contraste du texte ≥ 4.5:1 (3:1 pour grand texte)", tool: "axe" },
  "TTL-01": { desc: "Un seul <h1> et hiérarchie de titres sans saut", tool: "custom + axe" },
  "CARD-01": { desc: "Pas de card imbriquée dans une card", tool: "custom" },
};
