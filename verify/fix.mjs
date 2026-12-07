// verify/fix.mjs
// Corrections AUTOMATIQUES déterministes : uniquement les cas mécaniquement SÛRS, pour
// épargner des allers-retours à l'agent. Tout ce qui demande du jugement (classe à
// remplacer, texte de label, hiérarchie de titres…) reste à la charge de l'agent.
// N'opère que sur la zone fournie (contenu produit par l'agent), jamais sur le shell.

export function applyFixes(html) {
  const changes = [];

  // 1) Icône ri-* décorative VIDE sans aria-hidden/aria-label → aria-hidden="true"
  //    (élément vide = pur glyphe décoratif : correction sans risque)
  html = html.replace(/<(i|span)\b([^>]*)>(\s*)<\/\1>/gi, (m, tag, attrs, inner) => {
    if (!/\bclass\s*=\s*["'][^"']*\bri-[\w-]+/.test(attrs)) return m;
    if (/\baria-hidden\s*=/.test(attrs) || /\baria-label\s*=/.test(attrs)) return m;
    changes.push(`aria-hidden="true" ajouté à une icône ri-* décorative (<${tag}>)`);
    return `<${tag}${attrs} aria-hidden="true">${inner}</${tag}>`;
  });

  // 2) <img> sans alt → alt="" (défaut le moins nuisible ; À RENSEIGNER si l'image est informative)
  html = html.replace(/<img\b([^>]*?)\s*\/?>/gi, (m, attrs) => {
    if (/\balt\s*=/.test(attrs)) return m;
    changes.push('alt="" ajouté à une <img>, à renseigner si l\'image est informative');
    return `<img${attrs} alt="">`;
  });

  return { html, changes };
}
