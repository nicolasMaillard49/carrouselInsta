# Carousels Instagram — NMF Agence

Bibliothèque locale de carousels Instagram NMF + calendrier éditorial 12 semaines. Chaque carousel est un fichier HTML autonome, généré par le skill Claude `carousel-insta`, doté d'un viewer interactif et d'un bouton d'export PNG (1080×1350).

## Structure

```
carousels-insta/
├── index.html              ← galerie des carousels produits
├── calendrier.html         ← plan éditorial 12 semaines (36 posts)
├── calendrier.json         ← source du calendrier
├── carousels.js            ← manifeste auto-généré de la galerie
├── carousels/              ← un .html par carousel
├── assets/
│   ├── logo-nmf.png        ← logo NMF (déjà copié)
│   └── export-png.js       ← bouton "Exporter PNG" partagé
├── scripts/
│   └── build-index.js      ← scanne carousels/ et met à jour carousels.js
└── package.json
```

## Calendrier éditorial

`calendrier.html` affiche les 36 posts répartis sur 3 phases (Lancement S01-S04 · Autorité S05-S10 · Conversion S11-S12) avec :
- Highlight automatique du jour J et des posts à venir
- Filtres par phase et type (carousels uniquement)
- Bouton **« Copier prompt Claude »** sur chaque carousel — copie un prompt pré-rempli (hook, angle, format, CTA) à coller directement dans une session Claude

Source des données : `calendrier.json` (généré depuis le fichier Excel d'origine). Pour mettre à jour, ré-exporter le XLSX en JSON via le script Python qui a servi à la création.

## Workflow

### 1. Créer un carousel

Dans une session Claude (avec le skill `carousel-insta` actif) :

> Crée un carousel insta NMF sur **les 5 raisons d'avoir un site web en 2026**. Style éditorial clair, 5 slides, et inclus le bouton d'export PNG via `<script src="../assets/export-png.js"></script>`.

Claude génère le HTML complet. Sauvegarder dans :

```
carousels/YYYY-MM-DD-slug.html
```

**Convention de nommage** :
- `2026-05-14-x-raisons-site-web.html` — style clair par défaut
- `2026-05-14-maintenance.dark.html` — style sombre
- `2026-05-14-bilan.dark.Étude.html` — sombre + tag catégorie

### 2. Régénérer la galerie

```bash
npm run build
```

Le script scanne `carousels/`, extrait titre/date/style, met à jour `carousels.js`.

### 3. Visualiser

Soit ouvrir `index.html` directement au navigateur (file://), soit lancer un serveur local :

```bash
npm run serve
```

Puis ouvrir http://localhost:5500.

### 4. Exporter les slides en PNG

Ouvrir un carousel depuis la galerie → cliquer **« Exporter PNG »** en bas du viewer.
Chaque slide se télécharge en 1080×1350 dans le dossier de téléchargements du navigateur.

> Nécessite une connexion internet (chargement html2canvas via CDN au premier export).

## Direction artistique

Toute la DA NMF (palette, fonts, structure des slides, formules d'accroche) est définie dans le skill `carousel-insta` chez Claude. Ne pas dupliquer ici — référence unique.

- Violet accent : `#7B4FE0`
- Beige éditorial : `#F5F0E6`
- Sombre : `#1A1A1A`
- Fonts : Playfair Display (titres) + DM Sans (corps)

## Notes

- Les fichiers HTML générés par le skill sont **autonomes** (Google Fonts via CDN, SVG inline). Tu peux ouvrir n'importe quel `carousels/*.html` directement sans dépendre du reste du projet.
- Le script `export-png.js` est partagé : il fonctionne sur n'importe quel carousel qui l'inclut, sans modifier la structure du carousel.
- Le manifeste `carousels.js` n'est pas un fichier sensible — versionnable.
