---
description: Exécute le prompt en queue depuis le dashboard carousels-insta
---

Un prompt vient d'être envoyé depuis le dashboard. Il est queue dans `.claude/queue/next-prompt.md`.

## Procédure

1. **Lis** `.claude/queue/next-prompt.md` avec le tool Read. Le fichier contient un frontmatter YAML puis un prompt.

2. **Branche selon `kind`** :
   - Si le frontmatter contient `kind: brainstorm` → suis la procédure **BRAINSTORM** ci-dessous.
   - Sinon → suis la procédure **CAROUSEL** ci-dessous.

---

## Procédure BRAINSTORM (kind: brainstorm)

Le frontmatter contient : `brainstormId`, `topic`. Le but est de **proposer 3-5 angles**, pas de générer un carousel.

1. Signale le démarrage :
   ```bash
   curl -s -X POST http://localhost:3738/done \
     -H "Content-Type: application/json" \
     -d '{"postId":"<brainstormId>","hook":"Brainstorm","status":"progress","message":"Claude propose des angles…"}'
   ```

2. Réfléchis à 3-5 angles concrets pour le sujet — diversifie (perspectives, formats, styles, pilier différents). Évite les redites avec les sujets récurrents NMF déjà couverts.

3. Pour chaque angle, prépare un objet :
   - `hook` : phrase d'accroche provocatrice (max 60 chars)
   - `angle` : approche éditoriale (2-3 phrases concrètes)
   - `format` : `"Carousel 3 slides"` ou `"Carousel 4 slides"`
   - `style` : `"clair"` | `"sombre"` | `"mix"`
   - `pillar` : `"MANIFESTE"` | `"OFFRE"` | `"PREUVE"` | `"ÉDUCATION"` | `"COULISSES"`
   - `phase` : `"LANCEMENT"` | `"AUTORITÉ"` | `"CONVERSION"`
   - `cta` : appel à l'action final (15-25 mots)

4. **POST le résultat** sur le bridge :
   ```bash
   curl -s -X POST http://localhost:3738/brainstorm-result \
     -H "Content-Type: application/json" \
     -d '{"brainstormId":"<brainstormId>","topic":"<topic>","angles":[ ... ]}'
   ```

5. **Vide la queue** : écris dans `.claude/queue/next-prompt.md` :
   ```
   # Aucun prompt en queue
   ```

6. **Ne génère aucun HTML** pour un brainstorm. Annonce simplement à l'utilisateur que les angles sont envoyés au dashboard, où il peut en choisir un pour lancer la génération.

---

## Procédure CAROUSEL (kind absent / non-brainstorm)

Frontmatter typique : `postId`, `hook`, `format`, `style`.

**Style** (clé `style:` du frontmatter — valeurs possibles) :
- `editorial-clair` → Style 1A · Éditorial NMF clair (défaut si absent)
- `editorial-sombre` → Style 1B · Éditorial NMF sombre
- `papier-marker` → Style 2 · Papier-Marker (cahier d'écolier, surligneur fluo, soulignements main levée)

> **🔴 OBLIGATOIRE** : respecte le style imposé sans demander de confirmation. Le user a déjà fait son choix dans le dashboard — ta seule mission est de générer conformément à la DA documentée dans le skill `carousel-insta` pour ce style.

1. **Signale le démarrage au bridge** (OBLIGATOIRE) :
   ```bash
   curl -s -X POST http://localhost:3738/done \
     -H "Content-Type: application/json" \
     -d '{"postId":"<postId>","hook":"<hook>","status":"progress","message":"Génération en cours…"}'
   ```

2. **Exécute le prompt** — génère le carousel Instagram NMF avec le skill `carousel-insta`, en appliquant le **style imposé** par le frontmatter :
   - `editorial-clair` ou `editorial-sombre` → DA Style 1 (Cormorant + DM Sans, dégradés diagonaux, orbs violet flous, max 3-4 slides, palette violet #7B4FE0 / beige #F5F0E6 ou noir #1A1A1A).
   - `papier-marker` → DA Style 2 (papier texturé 4 calques, quadrillage 5mm sur slides contenu, surligneur fluo pastel sur titres italics Cormorant 700, soulignements marker main levée SVG sur mots-clés du corps, arbre pattes d'oiseau sur la slide sommaire, autant de slides contenu que de thèmes au sommaire). Référence : `public/carousels/2026-05-17-site-qui-vend.html`.

3. **Inclus les scripts éditeur + export PNG** dans le HTML généré, à la fin du `<body>` (ordre : éditeur d'abord) :
   ```html
   <script src="/assets/carousel-editor.js"></script>
   <script src="/assets/export-png.js"></script>
   ```

4. **Sauvegarde** le fichier dans `public/carousels/<date>-<slug>.html` à la racine du projet `D:\projets\carousels-insta\`. Convention : `YYYY-MM-DD-slug.html` (slug lowercase, sans accents, tirets).

5. **Vide la queue** : écris dans `.claude/queue/next-prompt.md` :
   ```
   # Aucun prompt en queue
   ```

6. **Notifie le bridge** :
   ```bash
   curl -s -X POST http://localhost:3738/done \
     -H "Content-Type: application/json" \
     -d '{"postId":"<postId>","hook":"<hook>","file":"public/carousels/<nom>.html","status":"done"}'
   ```
   Si erreur, envoie `"status":"error"` avec un `"message"` court.

7. **Annonce le résultat** : chemin du fichier + suggère d'ouvrir `/galerie`.

---

## Si la queue est vide

Si `.claude/queue/next-prompt.md` contient « Aucun prompt en queue » ou n'existe pas, dis-le simplement. **Ne ping pas `/done` ni `/brainstorm-result` dans ce cas.**
