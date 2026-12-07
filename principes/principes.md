# Principes : règles et interdits

## Contexte

Le thème itou est le design system de la **plateforme de l'inclusion** (services publics français). Il s'inscrit dans la continuité du [DSFR](https://www.systeme-de-design.gouv.fr/) (Design System de l'État) sans l'utiliser directement : il partage la typographie **Marianne**, la couleur bleu France `#000091`, et la rigueur d'accessibilité.

## Règles d'or

### 1. Bootstrap first, overrides ensuite

Le thème est un **surcharge de Bootstrap 5.3**. Utiliser les classes Bootstrap en priorité. Les classes custom itou (`c-box`, `c-card`, `c-form`, `c-stepper`, `s-*`) complètent Bootstrap là où il ne suffit pas.

### 2. HTML sémantique obligatoire

- `<header role="banner">`, `<main role="main">`, `<footer role="contentinfo">`
- `<nav role="navigation" aria-label="…">` pour chaque navigation
- Titres `<h1>` à `<h6>` hiérarchiquement ordonnés (jamais sauter un niveau)
- `<button>` pour les actions, `<a>` pour la navigation

### 3. Accessibilité RGAA

Le site vise la **conformité partielle RGAA**. Chaque composant doit :

- Avoir un **contraste suffisant** (ratio 4.5:1 minimum pour le texte)
- Être **navigable au clavier** (tabulation, Enter, Escape)
- Fournir des **alternatives textuelles** (`alt` sur les images, `aria-label` sur les boutons icône seule)
- Respecter les **rôles ARIA** (`role="status"` pour les infos, `role="alert"` pour les erreurs)
- Supporter `prefers-reduced-motion: reduce` (les animations sont désactivées)

### 4. Mobile-first

Le thème est responsive avec les breakpoints :

| Nom | Valeur | Usage |
|-----|--------|-------|
| `xs` | 0 | Mobile |
| `sm` | 560px | Petit mobile paysage |
| `md` | 768px | Tablette portrait |
| `lg` | 1024px | Tablette paysage / petit desktop |
| `xl` | 1280px | Desktop |
| `xxl` | 1640px | Grand desktop |
| `xxxl` | 2220px | Très grand écran (avec aside menu) |

### 5. Icônes Remix Icon uniquement

Toute icône doit utiliser **Remix Icon** (`ri-*`). Les icônes décoratives portent `aria-hidden="true"`. Les icônes porteuses de sens ont un `aria-label` ou un texte associé.

## Interdits

| Interdit | Raison |
|----------|--------|
| Inventer des couleurs hors palette | La palette est fermée et testée pour le contraste WCAG |
| Utiliser `!important` dans du CSS custom | Le thème l'utilise déjà stratégiquement ; un ajout crée des conflits |
| Cacher du contenu sans alternative accessible | Tout élément `display: none` ou `aria-hidden` doit avoir un équivalent |
| Nester des liens dans des liens | HTML invalide, UX confuse |
| Utiliser des divs cliquables au lieu de `<button>` ou `<a>` | Inaccessible au clavier |
| Ajouter du JS inline (`onclick="…"`) | Séparation des préoccupations ; utiliser `data-bs-*` ou des event listeners |
| Ignorer les états `:disabled` | Les composants ont des styles disabled dédiés : les utiliser |
| Utiliser Font Awesome ou autre icon font | Remix Icon est la seule icon font du thème |
| Sauter des niveaux de titres | L'arbre des titres doit être strictement hiérarchique |
| Mode sombre | `$enable-dark-mode: false`, pas de dark mode sur ce thème |

## Convention de nommage

### Préfixes des classes custom

| Préfixe | Signification | Exemple |
|---------|---------------|---------|
| `c-` | Composant custom | `c-box`, `c-card`, `c-form`, `c-stepper` |
| `s-` | Section de page | `s-header`, `s-main`, `s-footer-legal` |
| `l-` | Layout | `l-authenticated` |
| `has-` | Modificateur d'état | `has-one-link-inside`, `has-ellipsis`, `has-external-link` |
| `is-` | État dynamique | `is-openable` |

### Modificateurs BEM-like

Les composants custom utilisent le double tiret pour les variantes :
- `c-box--action`, `c-box--results`, `c-box--summary`
- `c-box--results__header`, `c-box--results__body`, `c-box--results__footer`

## Focus et navigation clavier

Le thème définit un outline de focus cohérent :

```css
:focus-visible {
  outline-offset: 2px;
  outline: #0a76f6 1px solid;  /* $blue */
}
```

Pour les éléments interactifs (`.form-control`, `.btn`, `.accordion-button`) :

```css
&:focus-visible {
  outline-offset: 2px;
  outline: #0a76f6 2px solid;  /* plus épais */
}
```
