# Contenus : rédaction, ton, accessibilité

## Contexte éditorial

La plateforme **Les emplois de l'inclusion** est un service public numérique. Elle s'adresse à des publics variés : candidats en insertion, prescripteurs (Pôle emploi, missions locales, travailleurs sociaux), employeurs solidaires (SIAE, EA, GEIQ…) et institutions partenaires.

## Principes de rédaction

### 1. Clarté avant tout

- Phrases courtes (max 20 mots idéalement)
- Un concept par paragraphe
- Vocabulaire du quotidien, pas du jargon administratif
- Expliquer les acronymes à la première occurrence : IAE (Insertion par l'Activité Économique)

### 2. Vouvoiement

Le site vouvoie systématiquement l'utilisateur.

```
✅ « Vous pouvez consulter votre tableau de bord. »
❌ « Tu peux consulter ton tableau de bord. »
```

### 3. Écriture inclusive légère

Favoriser les formulations épicènes ou les doublets courts :

```
✅ « les personnes accompagnées »
✅ « candidat ou candidate »
❌ « candidat·e·s » (pas de point médian dans les interfaces)
```

### 4. Tonalité

- **Bienveillante** : on s'adresse à des personnes en situation fragile
- **Professionnelle** : c'est un service public
- **Encourageante** : valoriser les avancées, rassurer sur les démarches
- **Directe** : pas de formules alambiquées

```
✅ « Votre candidature a été envoyée. »
❌ « Nous avons le plaisir de vous informer que votre candidature a bien été prise en compte. »
```

## Hiérarchie des titres

### Règle stricte

L'arbre des titres doit être **strictement hiérarchique** : `h1 > h2 > h3`, sans sauter de niveau.

- **Une seule `<h1>`** par page
- Les titres structurent le contenu, pas la mise en forme
- Pour un style visuel différent du niveau sémantique, utiliser les classes `.h1` à `.h6`

```html
<!-- Correct : h2 visuel mais sémantiquement un h3 -->
<h3 class="h2">Sous-section importante</h3>

<!-- Incorrect : sauter h2 -->
<h1>Titre</h1>
<h3>Sous-titre</h3> <!-- ❌ manque un h2 -->
```

## Labels et textes d'interface

### Boutons

| Action | Label | Icône |
|--------|-------|-------|
| Soumettre un formulaire | « Valider », « Enregistrer », « Envoyer » | aucune ou `ri-check-line` |
| Annuler | « Annuler » | aucune |
| Retour | « Retour » | `ri-arrow-left-line` |
| Supprimer | « Supprimer » | `ri-delete-bin-line` |
| Voir le détail | « Voir le détail », « Consulter » | `ri-eye-2-line` |
| Lien externe | « Voir le service » | `ri-arrow-right-up-line` |
| Export | « Exporter » | `ri-download-line` |

### Messages d'état

| Situation | Rôle ARIA | Exemple |
|-----------|-----------|---------|
| Confirmation | `role="status"` | « Votre candidature a été envoyée avec succès. » |
| Avertissement | `role="status"` | « Attention, cette action est irréversible. » |
| Erreur | `role="alert"` | « Veuillez corriger les erreurs avant de continuer. » |
| Erreur de champ | `invalid-feedback` | « Ce champ est obligatoire. » / « Format d'email invalide. » |

### Textes d'aide (form-text)

Placer sous le champ, bref et actionnable :

```html
<span class="form-text">Format : 06 12 34 56 78</span>
```

### Placeholder

Le placeholder ne remplace jamais le label. Il donne un exemple de format :

```html
<input type="email" class="form-control" placeholder="nom@exemple.fr">
```

## Accessibilité rédactionnelle

### Images

| Type | Attribut `alt` |
|------|----------------|
| Décorative (illustration) | `alt=""` |
| Informative (logo) | `alt="Les emplois de l'inclusion"` |
| Lien image | `alt` décrit la destination |

### Liens

- Le texte du lien doit être **explicite** hors contexte
- Pas de « cliquez ici » ou « en savoir plus » seul

```html
✅ <a href="#">Consulter la documentation IAE</a>
❌ <a href="#">Cliquez ici</a>
```

### Liens externes

Ajouter la classe `.has-external-link` et les attributs :

```html
<a href="https://…" class="has-external-link" target="_blank" rel="noopener"
   aria-label="Documentation IAE (ouverture dans un nouvel onglet)">
  Documentation IAE
</a>
```

L'icône de lien externe est ajoutée automatiquement via `::after`.

### Liens de téléchargement

```html
<a href="/fichier.pdf" class="has-downloadable-file">
  Télécharger le guide (PDF, 2 Mo)
</a>
```

Mentionner le format et le poids du fichier dans le texte du lien.

### Tableaux

- Toujours utiliser `<th>` pour les en-têtes
- Ajouter `scope="col"` ou `scope="row"` selon le cas
- Les tableaux de données doivent avoir un `<caption>` ou un titre associé

```html
<table class="table">
  <caption class="visually-hidden">Liste des candidatures</caption>
  <thead>
    <tr>
      <th scope="col">Nom</th>
      <th scope="col">Statut</th>
    </tr>
  </thead>
  <!-- ... -->
</table>
```

### Navigation au clavier

Tous les éléments interactifs doivent être accessibles via :
- **Tab** : navigation séquentielle
- **Enter / Space** : activation
- **Escape** : fermeture (modals, dropdowns, offcanvas)
- **Flèches** : navigation dans les tabs, accordéons

### Textes masqués pour les lecteurs d'écran

```html
<!-- Texte visible uniquement par les lecteurs d'écran -->
<span class="visually-hidden">Description pour les lecteurs d'écran</span>
```

### Skip links

Chaque page doit commencer par un lien d'accès rapide au contenu :

```html
<div class="c-skiplinks">
  <a href="#main-content" class="btn btn-primary">Aller au contenu principal</a>
</div>
```

## Dates et nombres

- Format de date : **JJ/MM/AAAA** (ex: 15/03/2024)
- Format d'heure : **HH:MM** en 24h
- Séparateur de milliers : espace insécable (`&nbsp;` ou ` `)
- Séparateur décimal : virgule

## Gestion des états vides

Quand une liste ou un résultat de recherche est vide, afficher un message explicite et si possible une action :

```html
<div class="text-center py-5">
  <p class="text-muted">Aucun résultat ne correspond à votre recherche.</p>
  <a href="#" class="btn btn-outline-primary">Modifier les filtres</a>
</div>
```

## Gestion du chargement

Pour les zones qui chargent du contenu de manière asynchrone :

```html
<!-- Overlay de chargement -->
<div class="has-spinner-loading">
  <div class="card">
    <!-- contenu qui sera remplacé -->
  </div>
</div>
```

Pour les boutons de soumission :

```html
<button class="btn btn-primary btn-ico" type="submit">
  <span class="stable-text">Envoyer</span>
  <span class="loading-text">
    <span class="spinner-border spinner-border-sm" aria-hidden="true"></span>
    Envoi en cours…
  </span>
</button>
```

Ajouter `.has-spinner-loading` sur le bouton ou son parent pour basculer entre les deux textes.

## Impression

Le thème inclut des styles d'impression (`_print.scss`). L'en-tête d'impression (`.s-header-print`) affiche le logo et la date.

Pour masquer un élément à l'impression, utiliser les classes Bootstrap :
```html
<div class="d-print-none">Visible à l'écran uniquement</div>
```
