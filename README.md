# Carousels Insta — Dashboard NMF Agence

Dashboard Next.js 16 / Tailwind v4 / shadcn pour piloter le planning éditorial Instagram NMF (12 semaines, 36 posts, 17 carousels) et la bibliothèque des carousels produits.

## Stack

- **Next.js 16** (App Router, TypeScript, Turbopack)
- **Tailwind CSS v4** avec `@theme` (tokens NMF natifs)
- **shadcn/ui** (Card, Badge, Tabs, Progress, Sheet…)
- **lucide-react** pour les icônes
- **next/font** (Playfair Display + DM Sans + JetBrains Mono)

## Pages

| Route | Rôle |
|---|---|
| `/` | Dashboard — aujourd'hui, prochain carousel, progression par phase, à venir |
| `/calendrier` | Plan éditorial 12 semaines, filtres phase/format, prompts Claude prêts à copier |
| `/galerie` | Scan automatique de `public/carousels/*.html` → grille des carousels produits |
| `/kpis` | Saisie mensuelle des 9 indicateurs (localStorage) + stories + hashtags |

## Structure

```
carousels-insta/
├── src/
│   ├── app/
│   │   ├── page.tsx               ← /
│   │   ├── calendrier/page.tsx    ← /calendrier
│   │   ├── galerie/page.tsx       ← /galerie
│   │   ├── kpis/page.tsx          ← /kpis
│   │   ├── layout.tsx             ← Sidebar + fonts
│   │   └── globals.css            ← @theme NMF tokens
│   ├── components/
│   │   ├── sidebar.tsx
│   │   ├── post-card.tsx
│   │   ├── copy-prompt-button.tsx
│   │   ├── tags.tsx
│   │   └── ui/                    ← shadcn primitives
│   ├── data/
│   │   └── calendrier.json        ← source du planning (36 posts)
│   └── lib/
│       ├── calendrier.ts          ← helpers (today, isPast, buildClaudePrompt…)
│       ├── types.ts               ← types TS du calendrier
│       └── utils.ts               ← cn() shadcn
├── public/
│   ├── assets/
│   │   ├── logo-nmf.png
│   │   └── export-png.js          ← bouton d'export PNG à inclure dans chaque carousel
│   └── carousels/                 ← un .html par carousel (auto-listés par /galerie)
└── _legacy/                       ← anciennes pages HTML standalone (sauvegarde)
```

## Commandes

```bash
npm run dev:all   # lance le dashboard (3737) + le bridge Claude (3738) en parallèle
npm run dev       # dashboard Next.js seul (http://localhost:3737)
npm run bridge    # bridge local pour Claude Code seul (http://localhost:3738)
npm run build     # build production
npm run start     # serveur production
```

## Workflow

1. Lance `npm run dev:all` (un seul terminal)
2. Ouvre une 2e fenêtre terminal et lance ta session Claude Code (`claude`)
3. Ouvre `http://localhost:3737/` → vue d'ensemble du jour
4. Dans `/calendrier`, repère un carousel à produire
5. Clique **« Envoyer à Claude Code »** sur la card
   → le bridge écrit le prompt dans `.claude/queue/next-prompt.md`
6. Dans ta session Claude Code, tape `/next`
   → je lis le prompt et génère le carousel HTML
   → je le sauvegarde dans `public/carousels/YYYY-MM-DD-slug.html`
   → je vide la queue
7. `/galerie` le détecte automatiquement (scan filesystem)
8. Clique la card → ouvre le carousel → bouton « Exporter PNG » → 1080×1350

> Si le bridge est down (port 3738 indispo), le bouton fallback automatiquement : il copie juste le prompt dans le presse-papier. Affiche « Bridge offline · copié ».

### Convention de nommage carousels

```
2026-05-18-erreurs-seo-local.html             ← style clair par défaut
2026-05-25-savoir-faire-francais.dark.html    ← style sombre
2026-06-12-portfolio.dark.Preuve.html         ← sombre + tag catégorie
```

## DA NMF

Couleurs (déclarées dans `globals.css @theme`) :
- `--color-nmf-violet` : `#7B4FE0`
- `--color-nmf-beige` : `#F5F0E6`
- `--color-nmf-dark` : `#1A1A1A`
- `--color-phase-lancement` / `autorite` / `conversion`
- `--color-pillar-manifeste` / `offre` / `preuve` / `education` / `coulisses`

Fonts : Playfair Display (display) · DM Sans (sans) · JetBrains Mono (mono).
