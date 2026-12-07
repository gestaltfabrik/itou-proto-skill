---
name: itou-proto-skill
description: Prototyper des maquettes HTML conformes au design system itou-theme (plateforme « Les emplois de l'inclusion »). À utiliser dès qu'on veut une maquette, un prototype, un écran, une page ou une UI réutilisant les composants itou, même sans le mot « maquette » (ex. « montre à quoi ça ressemblerait », « fais l'écran de candidature », « une page de résultats itou »). Tout vient du catalogue généré (jamais de composant inventé) et la conformité est vérifiée avant livraison.
---

# Prototypage itou-theme

Construire une maquette HTML **statique et conforme** au design system itou-theme, à partir d'un catalogue **généré** depuis la source (jamais un composant inventé, jamais une valeur en dur).

## Ordre de lecture (ne pas lire `app.css`/`app.scss` : tout est dans le catalogue)

1. **`catalog/decision-map.md`** : pour chaque « job » de l'écran, quel composant utiliser (colonne *Instead* = quoi prendre à la place si on hésite).
2. **`catalog/templates.json`** : gabarits d'écran (sections/partials) ; **démarrer du template le plus proche**, pas d'une page vide. S'il n'y en a pas, le signaler.
3. **`catalog/components.json`** : pour chaque composant retenu : son `contract` (`useFor` / `never`), ses `stories` (**HTML réellement rendu** à coller), `classesUsed`, `requiredAttributes`.
4. **`principes/principes.md`** + **`principes/redaction.md`** : règles d'or, accessibilité, titres, ton et libellés.
5. **`catalog/legal-classes.json`** / **`catalog/legal-values.json`** : l'autorisé : classes, couleurs, espacements.

## Règles de construction

- **CLS-01** : n'utiliser **que** des classes présentes dans `legal-classes.json`.
- **CMP** : n'utiliser **que** des composants du catalogue, via leurs `stories` ; **ne pas inventer de variante** hors `argTypes`.
- **VAL-01 / TOK-01** : jamais de couleur/espacement en dur hors `legal-values.json`, jamais de `style=` inline pour restyler un composant.
- **Contrats** : respecter les `never` et `requiredAttributes` de chaque composant (ex. `btn-ico-only` → `aria-label` ; icône `ri-*` décorative → `aria-hidden`).
- **Hors-catalogue = étiqueté** : si le catalogue ne couvre pas un besoin, l'envelopper avec un préfixe de classe `x-` **et** les attributs `data-new data-job="…" data-why="…"`. **Jamais d'invention silencieuse.** Ces parties seront relevées par VERIFY et routées vers le triage.

## Squelette HTML

**Préférer un gabarit de page réel** (`catalog/templates.json`, `kind: "page"`, ex. `authenticated-dashboard`, `authenticated-form`) : il contient déjà **header, navigation et footer rendus**. Réécrire ses chemins d'assets `./stylesheets|javascripts|images|fonts/…` vers le CDN épinglé (et supprimer tout lien absolu vers `emplois.inclusion.beta.gouv.fr` : la feuille de style de prod est redondante avec `app.css` et bloque le rendu), puis injecter le contenu à la place de `<!-- CONTENU À INJECTER -->`, **encadré par `<!-- BUILD:START -->` et `<!-- BUILD:END -->`** (VERIFY ne contrôle que cette zone, le shell de page est du code itou de confiance). Le squelette minimal ci-dessous n'est qu'un **repli** si aucun gabarit ne convient.

Lier le **CSS compilé** (jamais `app.scss`). Le repo n'ayant pas de tag fiable, on **épingle par SHA de commit** (`pinnedSha` du `manifest.json`) ; `@main` donne la dernière version :

```html
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>…</title>
  <link rel="stylesheet" crossorigin
        href="https://cdn.jsdelivr.net/gh/gip-inclusion/itou-theme@<pinnedSha>/dist/stylesheets/app.css">
</head>
<body id="top" class="l-authenticated">
  <nav role="navigation" aria-label="Accès rapide" class="c-skiplinks">
    <ul><li><a href="#main">Aller au contenu principal</a></li></ul>
  </nav>
  <header role="banner" id="header"><!-- template header --></header>
  <main class="s-main" role="main" id="main">
    <div class="container"><!-- contenu --></div>
  </main>
  <footer role="contentinfo" id="footer"><!-- template footer --></footer>
  <!-- JS Bootstrap si composants interactifs (dropdown, modal, tabs…) -->
  <script src="https://cdn.jsdelivr.net/npm/@popperjs/core@2.11.8/dist/umd/popper.min.js" crossorigin></script>
  <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.min.js" crossorigin></script>
</body>
</html>
```

## Étapes

1. **Cadrer l'écran** → son job → template de départ (`decision-map` + `templates.json`).
2. **Composer** bloc par bloc : pour chaque besoin, choisir le composant (decision-map) et coller son `story.html` (components.json).
3. **Rédiger** titres/libellés/ton selon `principes/`.
4. **Étiqueter** tout hors-catalogue (`x-`, `data-new/job/why`).
5. **Vérifier et corriger en boucle** (voir ci-dessous). Ne livrer l'artefact HTML **que si la vérif passe** (exit 0).

## Boucle VERIFY ↔ FIX (obligatoire avant livraison)

1. `node verify/verify.mjs <fichier.html> --fix` : applique les corrections **sûres** automatiquement (`aria-hidden` sur icône décorative vide, `alt=""` sur image sans alt), puis re-vérifie et affiche le score.
2. Pour **chaque défaut restant**, corriger **selon le catalogue** (pas de rustine) :
   - `CLS-01` classe hors allowlist → remplacer par le composant/la classe du catalogue (via `decision-map`).
   - `A11Y-BTN` → ajouter un `aria-label` explicite au bouton icône seule.
   - `FIELD-01` → associer un `<label for="…">` (ou `aria-label`).
   - `TTL-01` → corriger la hiérarchie des titres (ajouter le niveau manquant, un seul `h1`).
   - `COL-01` / `CMP-04` → remplacer la valeur/couleur en dur par une classe utilitaire ou un token.
   - `CMP-03` → compléter `data-job` et `data-why` sur la partie `data-new`.
   - **Aucune correction évidente** → **étiqueter** la partie en `x-` + `data-new data-job data-why` et la laisser au triage (ne jamais inventer en silence).
3. **Relancer** `node verify/verify.mjs <fichier.html>` ; **répéter** jusqu'à **exit 0**. Ne jamais masquer un défaut pour passer la vérif.

## Régénérer / mettre à jour le catalogue

- Régénérer : `node generator/build-catalog.mjs` (voir `README.md`). Le catalogue est dérivé des stories Storybook d'itou-theme.
- Vérifier l'amont : `node generator/check-update.mjs` (local, hors-ligne) ou `--remote` (API GitHub, poste/CI). Détection par **SHA des chemins surveillés** (`src/stylesheets`, `src/stories`), insensible aux bumps de dépendances.
- Mettre à jour : `node generator/update.mjs` → régénère **si** évolution réelle, met à jour le manifeste. En CI, ça ouvre une PR (validation humaine = la mise à jour explicite).
