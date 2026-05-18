#!/usr/bin/env node
// Scanne le dossier carousels/ et régénère carousels.js (manifeste de la galerie).
//
// Usage : node scripts/build-index.js
//
// Convention de nommage des fichiers :
//   YYYY-MM-DD-slug.html             → style 'light' par défaut
//   YYYY-MM-DD-slug.dark.html        → style 'dark'
//   YYYY-MM-DD-slug.[tag].html       → tag = catégorie (Pédagogie, Offre, Étude, etc.)
//   YYYY-MM-DD-slug.dark.[tag].html  → combinaison
//
// Le titre est extrait :
//   1. de la balise <title> du fichier
//   2. sinon du <h1> ou du premier titre de cover
//   3. sinon du slug lui-même (en title-case)

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = join(__dirname, '..');
const carouselsDir = join(projectRoot, 'carousels');
const output = join(projectRoot, 'carousels.js');

const files = readdirSync(carouselsDir).filter(f => f.endsWith('.html')).sort();

const carousels = files.map(file => {
  const html = readFileSync(join(carouselsDir, file), 'utf8');

  // Extraire date + slug + flags depuis le nom de fichier
  const name = basename(file, '.html');
  const dateMatch = name.match(/^(\d{4}-\d{2}-\d{2})-(.+)$/);
  if (!dateMatch) {
    console.warn(`⚠ Fichier ignoré (format YYYY-MM-DD-slug.html attendu) : ${file}`);
    return null;
  }
  const date = dateMatch[1];
  let rest = dateMatch[2];

  let style = 'light';
  let tag = '';
  const parts = rest.split('.');
  const slugParts = [];
  for (const p of parts) {
    if (p === 'dark') style = 'dark';
    else if (slugParts.length === 0) slugParts.push(p);
    else tag = p;
  }
  const slug = slugParts[0];

  // Titre depuis <title>, ou h1/cover, ou slug
  let title = (html.match(/<title>([^<]+)<\/title>/i)?.[1] || '').trim();
  if (!title || /^carousel\b/i.test(title)) {
    const h1 = html.match(/<h1[^>]*>([\s\S]+?)<\/h1>/i)?.[1]
      || html.match(/class="title-xl"[^>]*>([\s\S]+?)<\//i)?.[1]
      || '';
    title = h1.replace(/<[^>]+>/g, '').trim();
  }
  if (!title) {
    title = slug.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  }

  return { file, title, date, style, tag };
}).filter(Boolean);

const manifest = `// Manifest des carousels — régénéré automatiquement par \`node scripts/build-index.js\`
// Format : { file, title, date (YYYY-MM-DD), style: 'light'|'dark', tag?, cover? (1 lettre/emoji) }
window.__CAROUSELS__ = ${JSON.stringify(carousels, null, 2)};
`;

writeFileSync(output, manifest, 'utf8');
console.log(`✓ ${carousels.length} carousel${carousels.length > 1 ? 's' : ''} indexé${carousels.length > 1 ? 's' : ''} dans carousels.js`);
