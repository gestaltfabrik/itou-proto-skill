# itou-proto-skill

Skill de prototypage de maquettes HTML à partir du design system **itou-theme**, pour agents IA (chat interne Claude, Claude Code, opencode).

## Structure

```
itou-proto-skill/
├── SKILL.md                 # instructions de l'agent (BUILD + boucle VERIFY/FIX)
├── package.json             # scripts ; ZÉRO dépendance (Node pur)
├── manifest.json            # version/SHA épinglés + SHA des chemins surveillés + dates + hashes
├── catalog/                 # CATALOGUE GÉNÉRÉ (bundlé) : lu au build et à la vérif
│   ├── components.json      # composants dérivés des stories (+ contrats useFor/never/checkedBy)
│   ├── legal-classes.json · legal-values.json   # allowlist + couleurs/espacements autorisés
│   ├── decision-map.{md,json}  # quel composant pour quel job (+ Instead)
│   ├── templates.json       # fragments + gabarits de page complets
│   └── check-coverage.md · rules.json · llms.txt
├── principes/               # couche éditoriale « nôtre » (lue au build)
│   └── principes.md · redaction.md · contracts-overlay.json
├── generator/               # GÉNÉRATION / MISE À JOUR + outils (maintenance, Node pur)
│   ├── lib.mjs · extract-stories.mjs · extract-classes.mjs · extract-tokens.mjs
│   ├── extract-templates.mjs · build-contracts.mjs · check-ids.mjs
│   ├── build-catalog.mjs · check-update.mjs · update.mjs
│   ├── demo-build.mjs       # démo : assemble des maquettes depuis le catalogue
│   └── components.schema.json  # contrat (schéma) du catalogue
├── verify/                  # VÉRIFICATION (hors-ligne, Node pur)
│   └── lint.mjs · verify.mjs · fix.mjs · run-axe.mjs · fixtures/
├── evals/                   # cas de test (format `claude plugin eval`)
└── .github/workflows/poll-upstream.yml   # CI : poll → PR
```

## Contenu & packaging

- **Livré avec le skill** : `SKILL.md`, `catalog/`, `principes/`, `generator/`, `verify/`, `evals/`, `package.json`.
- **JAMAIS livré** : `node_modules/` (le skill est en **Node pur, zéro dépendance**), le clone `itou-theme/` (hors du skill), ni `demos/` (sorties régénérables, gitignorées).
- **BUILD + VERIFY fonctionnent hors-ligne** depuis le seul `catalog/`, ni clone ni réseau requis (le CSS compilé se charge côté navigateur via le CDN épinglé par SHA).
- **UPDATE** (`generator/`) a besoin d'un clone `itou-theme` + git + réseau → maintenance, exécutée en CI (poll → PR), pas au moment du build.

## Commandes

```bash
npm run demo          # assemble des maquettes de démo depuis le catalogue (hors-ligne)
npm run verify -- demos/dashboard.html [--fix] [--no-axe]
npm run check:update  # détecte une évolution amont (local ; --remote pour l'API GitHub)
npm run update        # régénère SI évolution réelle (maintenance)
npm run build:catalog # régénère le catalogue (maintenance). Env : ITOU_SRC, ITOU_EDITORIAL, OUT_DIR
```

Le catalogue des composants est dérivé des **stories Storybook** d'itou-theme (source de vérité
vivante), évaluées en Node pur (aucun navigateur ni build requis).

## CI : synchro automatique

`.github/workflows/poll-upstream.yml` surveille itou-theme (cron + manuel), régénère le catalogue
en cas d'évolution (détection par SHA), et **ouvre une PR** (jamais de push direct, le **merge est
humain**). La PR n'est créée que si `catalog/` a réellement changé.

> Note : ce fichier a dû être placé manuellement (l'écriture sous `.github/` par un agent est bloquée
> par sécurité). Après le renommage `cache/ → catalog/`, **penser à remplacer `cache/` par `catalog/`
> dans ce workflow** (gate `git diff` et `add-paths`), car je n'ai pas pu l'éditer.
