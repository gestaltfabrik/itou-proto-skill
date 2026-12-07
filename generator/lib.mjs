// generator/lib.mjs : helpers partagés, sans dépendance externe.

/** Retire les commentaires /* ... *\/ d'une feuille CSS. */
export function stripCssComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, "");
}

/**
 * Extrait les noms de classes CSS depuis une feuille compilée.
 * On ne regarde que les portions "sélecteur" (le texte qui précède un `{`),
 * jamais l'intérieur des blocs `{ ... }`, ce qui évite d'attraper des
 * valeurs numériques (ex: `0.125em`) comme si c'étaient des classes.
 * Les identifiants de classe valides commencent par une lettre, `_` ou `-`,
 * ce qui exclut les fragments qui commencent par un chiffre.
 */
export function extractCssClasses(css) {
  const noComments = stripCssComments(css);
  const selectorChunks = noComments.match(/[^{}]+(?=\{)/g) || [];
  const classes = new Set();
  const re = /\.(-?[A-Za-z_][\w-]*)/g;
  for (const chunk of selectorChunks) {
    // ignorer les préludes d'at-rules (@media, @keyframes…) : pas de classes utiles
    if (chunk.trimStart().startsWith("@")) {
      // on garde quand même les classes éventuelles après la condition média :
      // elles sont capturées via leur propre chunk, donc on peut sauter ici.
      continue;
    }
    let m;
    while ((m = re.exec(chunk)) !== null) classes.add(m[1]);
  }
  return [...classes].sort();
}

/** Extrait les classes utilisées dans un fragment HTML (attribut class). */
export function extractHtmlClasses(html) {
  const classes = new Set();
  const re = /class\s*=\s*("([^"]*)"|'([^']*)')/g;
  let m;
  while ((m = re.exec(html)) !== null) {
    const val = m[2] ?? m[3] ?? "";
    for (const c of val.split(/\s+/)) {
      if (c && !c.includes("{{") && !c.includes("}}")) classes.add(c);
    }
  }
  return [...classes].sort();
}

/** Slug ASCII stable à partir d'un libellé. */
export function slugify(s) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
