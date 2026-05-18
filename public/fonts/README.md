# Polices locales / commerciales

L'éditeur charge automatiquement ces polices SI tu déposes les fichiers ici. Si absentes, fallback automatique sur la stack (Cormorant Garamond + DM Sans).

## Convention de fichiers

Pour chaque police, crée un dossier (lowercase, tirets) et dépose les graisses au format **woff2** (recommandé), woff, otf ou ttf.

```
public/fonts/
├── canela/
│   ├── canela-regular.woff2     (400 normal)
│   ├── canela-italic.woff2      (400 italic)
│   ├── canela-medium.woff2      (500 normal)
│   ├── canela-bold.woff2        (700 normal)
│   └── canela-bolditalic.woff2  (700 italic)
├── didot/
│   ├── didot-regular.woff2
│   ├── didot-italic.woff2
│   └── didot-bold.woff2
└── pp-editorial-new/
    ├── pp-editorial-new-regular.woff2
    ├── pp-editorial-new-italic.woff2
    └── pp-editorial-new-bold.woff2
```

## Où obtenir les fichiers

- **Canela** — Commercial Type · https://commercialtype.com/catalog/canela (licence requise)
- **Didot** — Linotype / présent sur macOS · si tu en as une licence, exporte la version webfont
- **PP Editorial New** — Pangram Pangram · https://pangrampangram.com/products/editorial-new (souvent licence trial gratuite)

## Conversion TTF/OTF → WOFF2

Si tu as un .ttf ou .otf, convertis-le en .woff2 (50% plus léger) sur :
- https://transfonter.org/ (gratuit, en ligne)
- https://cloudconvert.com/ttf-to-woff2

## Comment ça marche techniquement

Le carousel-editor.js déclare automatiquement des `@font-face` quand tu cliques une police locale dans le picker. Si le fichier n'existe pas, le navigateur 404 silencieusement et tombe sur le fallback Cormorant Garamond. Aucune erreur visible.

## Ajouter une nouvelle police commerciale

Dans `public/assets/carousel-editor.js`, ajoute une entrée au map `LOCAL_FONT_FILES` :

```js
const LOCAL_FONT_FILES = {
  'Canela': 'canela',
  'Didot': 'didot',
  'PP Editorial New': 'pp-editorial-new',
  'Ma Nouvelle Police': 'ma-nouvelle-police',
};
```

Et dans `src/app/edit/[file]/editor-client.tsx`, ajoute-la au `FONT_CATALOG` avec `local: true`.
