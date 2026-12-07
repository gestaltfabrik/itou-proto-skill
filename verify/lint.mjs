// verify/lint.mjs
// Vérification STATIQUE d'une maquette HTML (Node pur, sans navigateur ni dépendance).
// Couvre les checks réalisables sans rendu : allowlist de classes, valeurs en dur,
// restyle inline, a11y de base, titres, et étiquetage des parties hors-catalogue.
// Les checks de rendu (contraste COL-03, etc.) sont dans run-axe.mjs (navigateur, Mac/CI).
//
// Portée : on ne vérifie QUE le contenu produit par l'agent. Si des balises
// <!-- BUILD:START --> … <!-- BUILD:END --> sont présentes, on se limite à l'intérieur
// (le reste = shell de page itou, du code de confiance qu'on ne ré-audite pas).

const COLOR_RE = /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(|\boklch\(|\b(red|blue|green|black|white|gray|grey|yellow|orange|purple|pink|brown|cyan|magenta)\b/;
// Préfixes légitimes mais hors CSS du thème : hooks JS et classes de libs tierces.
const IGNORE_PREFIX = /^(js-|dz-|select2|tns-|introjs-|ts-)/;

function scopeAuthored(html) {
  const m = html.match(/<!--\s*BUILD:START\s*-->([\s\S]*?)<!--\s*BUILD:END\s*-->/i);
  return m ? m[1] : html;
}
function* tagList(html) {
  const re = /<([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^>"'])*?)\/?>/g;
  let m;
  while ((m = re.exec(html)) !== null) yield { tag: m[1].toLowerCase(), raw: m[2] || "" };
}
function parseAttrs(raw) {
  const attrs = {};
  const re = /([a-zA-Z_:][\w:.-]*)\s*=\s*("([^"]*)"|'([^']*)'|(\S+))|([a-zA-Z_:][\w:.-]*)/g;
  let m;
  while ((m = re.exec(raw)) !== null) {
    if (m[1]) attrs[m[1].toLowerCase()] = m[3] ?? m[4] ?? m[5] ?? "";
    else if (m[6]) attrs[m[6].toLowerCase()] = "";
  }
  return attrs;
}
const classesOf = (attrs) => (attrs.class || "").split(/\s+/).filter(Boolean);
const isNewPart = (attrs) => "data-new" in attrs;
const baseClass = (c) => c.split(/--|__/)[0];

export function lint(html, { legalClasses }) {
  const scoped = scopeAuthored(html);
  const els = [...tagList(scoped)].map((t) => ({ tag: t.tag, attrs: parseAttrs(t.raw) }));
  const legal = legalClasses instanceof Set ? legalClasses : new Set(legalClasses || []);
  const results = [];
  const add = (id, failures, applies = true, advisory = false) =>
    results.push({ id, applies, advisory, passed: failures.length === 0, failures: failures.slice(0, 12) });

  const classOk = (c, attrs) => {
    if (c.startsWith("x-")) return isNewPart(attrs); // x- seulement sur une partie étiquetée
    if (legal.has(c) || legal.has(baseClass(c))) return true; // classe connue, ou variante BEM d'une base connue
    if (IGNORE_PREFIX.test(c)) return true; // hook JS / lib tierce
    return false;
  };

  // CLS-01 : classes dans l'allowlist (ou x- étiqueté, ou variante/vendor tolérée)
  {
    const fails = [];
    for (const e of els)
      for (const c of classesOf(e.attrs)) {
        if (c.startsWith("x-") && !isNewPart(e.attrs)) fails.push(`classe \`${c}\` hors d'une partie étiquetée data-new (<${e.tag}>)`);
        else if (!classOk(c, e.attrs)) fails.push(`classe hors design system : \`${c}\` (<${e.tag}>)`);
      }
    add("CLS-01", fails);
  }

  // CMP-03 : toute partie data-new porte data-job et data-why
  {
    const fails = [];
    for (const e of els)
      if (isNewPart(e.attrs)) {
        if (!e.attrs["data-job"]) fails.push(`partie data-new sans data-job (<${e.tag}>)`);
        if (!e.attrs["data-why"]) fails.push(`partie data-new sans data-why (<${e.tag}>)`);
      }
    add("CMP-03", fails, els.some((e) => isNewPart(e.attrs)));
  }

  // CMP-04 / COL-01 : pas de restyle inline, pas de couleur en dur (hors --vars, hors data-new)
  {
    const failRestyle = [];
    const failColor = [];
    for (const e of els)
      if (e.attrs.style && !isNewPart(e.attrs))
        for (const decl of e.attrs.style.split(";")) {
          const prop = (decl.split(":")[0] || "").trim().toLowerCase();
          if (!prop) continue;
          if (!prop.startsWith("--")) failRestyle.push(`style inline \`${prop}\` sur <${e.tag}>`);
          if (COLOR_RE.test(decl)) failColor.push(`couleur en dur dans le style de <${e.tag}>`);
        }
    for (const m of scoped.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)) if (COLOR_RE.test(m[1])) failColor.push("couleur en dur dans un bloc <style>");
    add("CMP-04", failRestyle, els.some((e) => e.attrs.style && !isNewPart(e.attrs)));
    add("COL-01", failColor, els.some((e) => e.attrs.style) || /<style/i.test(scoped));
  }

  // A11Y-BTN : bouton icône seule : aria-label
  {
    const fails = [];
    let applies = false;
    for (const e of els)
      if (classesOf(e.attrs).includes("btn-ico-only")) {
        applies = true;
        if (!e.attrs["aria-label"]) fails.push(`btn-ico-only sans aria-label (<${e.tag}>)`);
      }
    add("A11Y-BTN", fails, applies);
  }

  // A11Y-IMG : image, attribut alt présent
  {
    const imgs = els.filter((e) => e.tag === "img");
    add("A11Y-IMG", imgs.filter((e) => !("alt" in e.attrs)).map(() => "image sans attribut alt"), imgs.length > 0);
  }

  // FIELD-01 : champ a un label (for/id, aria-label, aria-labelledby). Approx. statique.
  {
    const labelFor = new Set();
    for (const e of els) if (e.tag === "label" && e.attrs.for) labelFor.add(e.attrs.for);
    const fields = els.filter((e) => ["input", "select", "textarea"].includes(e.tag) && !["hidden", "submit", "button", "reset", "image"].includes((e.attrs.type || "").toLowerCase()));
    const fails = [];
    for (const e of fields) {
      const ok = (e.attrs.id && labelFor.has(e.attrs.id)) || e.attrs["aria-label"] || e.attrs["aria-labelledby"];
      if (!ok) fails.push(`champ <${e.tag}> sans label associé (id/for, aria-label ou aria-labelledby)`);
    }
    add("FIELD-01", fails, fields.length > 0);
  }

  // TTL-01 : un seul h1, hiérarchie sans saut
  {
    const headings = els.filter((e) => /^h[1-6]$/.test(e.tag)).map((e) => +e.tag[1]);
    const fails = [];
    const h1 = headings.filter((n) => n === 1).length;
    if (h1 !== 1) fails.push(`${h1} <h1> trouvé(s) (attendu : 1)`);
    for (let i = 1; i < headings.length; i++) if (headings[i] > headings[i - 1] + 1) fails.push(`saut de titre h${headings[i - 1]} → h${headings[i]}`);
    add("TTL-01", fails, headings.length > 0);
  }

  // A11Y-ICON : icône ri-* décorative sans aria-hidden (ADVISORY) (décoratif vs signifiant indécidable en statique)
  {
    const fails = [];
    let applies = false;
    for (const e of els) {
      if (!classesOf(e.attrs).some((c) => /^ri-/.test(c))) continue;
      applies = true;
      if (!("aria-hidden" in e.attrs) && !e.attrs["aria-label"]) fails.push(`icône ri-* sans aria-hidden ni aria-label (<${e.tag}>), vérifier si décorative`);
    }
    add("A11Y-ICON", fails, applies, true);
  }

  const blocking = results.filter((r) => r.applies && !r.advisory);
  const passed = blocking.filter((r) => r.passed);
  const score = blocking.length ? +((passed.length / blocking.length) * 100).toFixed(1) : 100;
  return { results, applied: blocking.length, passed: passed.length, score };
}
