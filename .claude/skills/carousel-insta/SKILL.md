---
name: carousel-insta
description: >
  Génère des carousels Instagram professionnels aux couleurs et DA exactes de NMF Agence —
  DEUX styles disponibles : (1) ÉDITORIAL NMF (beige/crème ou sombre, typo serif massive,
  accent violet #7B4FE0, dégradés diagonaux + orbs flous), (2) PAPIER-MARKER (cahier d'écolier
  texturé, quadrillage 5mm, surligneur fluo pastel, soulignements main levée colorés, italics
  Cormorant). Logo NMF intégré automatiquement. Déclenche ce skill dès que l'utilisateur mentionne :
  carousel instagram, carousel insta, slide instagram, post carousel, contenu instagram,
  créer un carousel, faire un carousel, slides insta, publication instagram à slides, post
  multi-slides, carousel NMF, carousel papier, carousel cahier, carousel marker, carousel fluo.
  À utiliser aussi si l'utilisateur dit "crée-moi un carousel sur X", "fais-moi des slides pour
  instagram", "post insta carousel", "contenu pour instagram", "je veux poster un carousel".
  **TOUJOURS demander à l'utilisateur quel style choisir avant de générer.**
  Toujours intégrer le logo NMF dans chaque slide. Toujours respecter la DA NMF documentée.
---

# Carousel Instagram — NMF Agence

Skill pour générer des **carousels Instagram premium** parfaitement alignés avec la DA de NMF Agence.
Chaque carousel est livré en HTML interactif (prévisualisation) prêt à exporter slide par slide.

---

## Identité NMF Agence

- **Nom** : NMF Agence Web
- **Handle** : @nmf.agence
- **Site** : nmf-agence.com
- **Villes** : Bordeaux · Nîmes

---

## ⛔ CHOIX DU STYLE — DEMANDER AVANT DE GÉNÉRER

**Avant toute génération, poser la question à l'utilisateur** (sauf si le brief mentionne déjà explicitement un style). Deux styles co-existent et chacun a une vibe radicalement différente :

### Option A — STYLE 1 · ÉDITORIAL NMF
> Magazine de luxe, dégradé diagonal beige→violet pâle (ou noir→violet sombre), orbs violet flous, titres serif massifs, numéro filigrane, bloc « EN VRAI » avec bordure violette. Premium, posé, professionnel.
- Sous-variante **1A** : Éditorial clair (beige/crème) — la plus fréquente
- Sous-variante **1B** : Éditorial sombre (noir/violet) — covers d'impact

### Option B — STYLE 2 · PAPIER-MARKER (CAHIER D'ÉCOLIER)
> Carnet de notes manuscrit, papier beige texturé, quadrillage 5mm, titres en italic Cormorant surlignés au marqueur fluo pastel (rose/vert/violet/cyan/jaune), mots-clés soulignés à la main au marqueur de couleur (rouge/vert/violet/orange/bleu), sommaire en pattes d'oiseau. Pédagogique, organique, chaleureux.

**Si le user ne précise pas**, demander explicitement :
> « Quel style tu veux ? **1.** Éditorial NMF (clair ou sombre) · **2.** Papier-Marker (cahier d'écolier surligné) ? »

Référence d'exemple Style 2 : `D:\projets\carousels-insta\public\carousels\2026-05-17-site-qui-vend.html`

---

## Direction Artistique Complète

### Palette officielle
```
--violet-fort:   #7B4FE0   ← accent principal, mots-clés italic
--violet-clair:  #9B7FEB   ← variante plus douce (italic léger)
--violet-bg:     #EDE8F8   ← fond encadrés citation/secret
--beige:         #F5F0E6   ← fond principal style éditorial clair
--creme:         #FAF7F2   ← variante plus claire
--noir:          #1A1A1A   ← fond style sombre
--gris-num:      rgba(0,0,0,0.06)  ← numéro filigrane (style clair)
--gris-num-dark: rgba(255,255,255,0.06)  ← numéro filigrane (style sombre)
--texte:         #1A1A1A   ← corps de texte (style clair)
--texte-dark:    #F0EDE8   ← corps de texte (style sombre)
--muted:         #6B6B6B   ← texte secondaire, labels uppercase
--muted-dark:    rgba(255,255,255,0.5)
```

### Typographies
```css
/* TITRES — Serif massif */
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500;1,600&family=DM+Sans:wght@300;400;500&display=swap');

/* Display/Titres : Cormorant Garamond Bold (700) ou Regular (400) */
/* Mots-clés accent : Cormorant Garamond Italic (400-500) en violet */
/* Labels/Meta : DM Sans 400-500, UPPERCASE, letter-spacing: 2-3px */
/* Corps : DM Sans 400, line-height 1.6 */
/* Numéros géants : Cormorant Garamond Italic, opacity très faible */
```

### STYLE 1 — ÉDITORIAL NMF (2 sous-variantes : clair / sombre)

#### Sous-variante 1A — ÉDITORIAL CLAIR (plus fréquent)
- Fond : **dégradé diagonal** beige → crème → violet pâle (jamais un aplat plat). Ex :
  `linear-gradient(145deg, #F5F0E6 0%, #FAF7F2 45%, #EDE8F8 100%)` (varier l'angle 130-160deg entre les slides)
- Ajouter 1 ou 2 **orbs violet flous** (radial-gradient) en coins pour la profondeur :
  `radial-gradient(circle, rgba(155,127,235,0.18) 0%, transparent 65%)` sur un div absolute 400-520px positionné en coin (peut déborder hors slide)
- Texte : `#1A1A1A`
- Accent : `#7B4FE0`
- Numéro filigrane coin droit : `rgba(0,0,0,0.05)` en Cormorant italic géant
- Label catégorie : DM Sans uppercase, `#7B4FE0`, `letter-spacing: 3px`
- Séparateur : petit trait violet `#7B4FE0` sous le titre
- Encadré "EN VRAI" / citation : fond `#EDE8F8`, bordure gauche `#7B4FE0`

#### Sous-variante 1B — PREMIUM SOMBRE (cover ou slides d'impact)
- Fond : **dégradé diagonal** noir profond → noir → noir-violet. Ex :
  `linear-gradient(160deg, #0F0F18 0%, #1A1A1A 55%, #1F1530 100%)` (varier l'angle)
- 1 ou 2 **orbs violet flous** en coins :
  `radial-gradient(circle, rgba(123,79,224,0.22) 0%, transparent 65%)` sur un div absolute 400-520px
- Texte : `#F0EDE8`
- Accent : `#7B4FE0` ou `#9B7FEB`
- Même structure typo
- Bouton swipe : border `rgba(255,255,255,0.3)`, texte clair, arrondi pill

---

### STYLE 2 — PAPIER-MARKER (CAHIER D'ÉCOLIER)

**Vibe :** carnet de notes manuscrit, organique, pédagogique. Comme si tu lisais des sketchnotes prises au stylo sur un cahier à petits carreaux. Très différent du Style 1 (éditorial premium) — ici c'est chaleureux, intime, fait-main.

**Référence concrète** : `D:\projets\carousels-insta\public\carousels\2026-05-17-site-qui-vend.html`

#### Palette Style 2
```
--paper:        #FAF7EE              ← base papier (presque blanc cassé, pas marron)
--paper-gradient: linear-gradient(135deg, #FDFBF5 0%, #FAF7EE 50%, #F5F1E5 100%)
                  ⚠️ JAMAIS aller plus foncé que ça — virer trop beige/marron est le piège
                  Style 2. Garder le rendu papier près du blanc avec juste un soupçon de crème.
--ink:          #141414              ← texte principal (noir profond, pas pur)
--mut:          #6B6B6B              ← labels, numérotation
--grid-line:    rgba(80,100,140,0.22) ← lignes du quadrillage (gris bleuté)
--grid-line-strong: rgba(80,100,140,0.32) ← lignes principales (tous les 5 carreaux)

/* SURLIGNEURS FLUO pastel (titres) */
--fluo-pink:    #F8B5C5
--fluo-green:   #C8F0A8
--fluo-violet:  #D8C5F5
--fluo-cyan:    #A8E8E0
--fluo-yellow:  #F2E96A
--fluo-rose:    #FBC5BE

/* MARQUEURS soulignements main (mots-clés dans le corps) */
--u-red:        #C84444
--u-green:      #2E8B6E
--u-violet:     #8A56D5
--u-orange:     #D88240
--u-blue:       #5685B5
```

#### Typo Style 2
```
Titres        : Cormorant Garamond ITALIC 700 (toujours italic, c'est la signature)
Corps         : Cormorant Garamond MEDIUM 500 (PAS DM Sans — on garde le serif partout)
Phrase cover  : Cormorant Garamond 500, taille 64-72px
Titre slide   : Cormorant Garamond italic 700, 72px, surligné fluo
Corps texte   : Cormorant Garamond 500, 42px, line-height 1.45
Numérotation  : DM Sans 13px letter-spacing:4px (seul DM Sans qui reste)
Labels arbre  : Cormorant Garamond italic 46px
```

#### Texture papier (4 calques superposés)
```html
<div class="paper-bg"></div>     <!-- gradient diagonal beige -->
<div class="grid-bg"></div>      <!-- quadrillage SI slide contenu -->
<div class="paper-fibers"></div> <!-- fibres SVG turbulence -->
<div class="paper-noise"></div>  <!-- bruit fractal fin -->
```

CSS clé (base papier blanc cassé, textures en gris neutre pour ne pas teinter en marron) :
```css
.paper-bg {
  background:
    radial-gradient(ellipse at 18% 22%, rgba(0,0,0,0.008) 0%, transparent 55%),
    radial-gradient(ellipse at 82% 78%, rgba(0,0,0,0.010) 0%, transparent 55%), /* GRIS neutre, pas brun */
    linear-gradient(135deg, #FDFBF5 0%, #FAF7EE 50%, #F5F1E5 100%);
}
.paper-noise {
  /* feColorMatrix en GRIS neutre (R=G=B=0.10) — pas de teinte sépia.
     alpha 0.42 + rect opacity 0.45 + layer opacity 0.55 = grain visible mais subtil */
  background-image:url("data:image/svg+xml;utf8,<svg xmlns='...'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2'/><feColorMatrix values='0 0 0 0 0.10  0 0 0 0 0.10  0 0 0 0 0.10  0 0 0 0.42 0'/></filter><rect opacity='0.45'/></svg>");
  opacity:0.55; mix-blend-mode:multiply;
}
.paper-fibers {
  /* feColorMatrix GRIS (R=G=B=0.11), feTurbulence baseFrequency='0.012 0.55' pour fibres horizontales */
  opacity:0.4; mix-blend-mode:multiply;
}

/* 🔴 OBLIGATOIRE — pendant l'export PNG, html-to-image rend dans un foreignObject SVG
   où mix-blend-mode:multiply finit par assombrir TOUT le contenu (texte + fond).
   On neutralise les 2 calques texturés pendant l'export. La texture est perdue sur
   le PNG mais le rendu reste propre et lisible (pas d'effet masque assombrissant). */
body.nmf-exporting .paper-noise,
body.nmf-exporting .paper-fibers {
  display:none !important;
}
```

#### Quadrillage (slides contenu uniquement)
**5mm cahier d'écolier** — `background-size: 40px 40px` avec lignes principales toutes les 5 cases (200px). La couleur des carreaux est pilotée par **deux variables CSS** définies sur `:root` (modifiables en live depuis l'éditeur via `setGridColor`).

```css
:root {
  --grid-line:        rgba(80,100,140,0.22);  /* lignes fines, défaut bleuté */
  --grid-line-strong: rgba(80,100,140,0.32);  /* lignes principales tous les 5 carreaux */
}
.grid-bg {
  position:absolute; inset:0; z-index:2; /* z-index 2 pour passer au-dessus des textures */
  background-image:
    linear-gradient(var(--grid-line) 1px, transparent 1px),
    linear-gradient(90deg, var(--grid-line) 1px, transparent 1px);
  background-size: 40px 40px;
  background-position: 20px 20px;
}
.grid-bg::after {
  content:''; position:absolute; inset:0;
  background-image:
    linear-gradient(var(--grid-line-strong) 1.2px, transparent 1.2px),
    linear-gradient(90deg, var(--grid-line-strong) 1.2px, transparent 1.2px);
  background-size: 200px 200px;
  background-position: 20px 20px;
}
```

> **🔴 Obligatoire pour Style 2** : utiliser les variables `--grid-line` / `--grid-line-strong` (jamais hardcoder les couleurs dans `linear-gradient`). Sans ça, le picker « Quadrillage » de l'éditeur ne peut pas changer la couleur.

> **Picker éditeur** : section « Quadrillage » dans l'éditeur (`/edit/...`) — 8 presets (bleuté défaut, gris, violet NMF, vert sauge, rouge sang, beige, noir…) + color picker custom + pipette. Commande postMessage : `{cmd: 'setGridColor', value: '#RRGGBB'}`. Les opacités .22 / .32 sont auto-calculées par `setGridColor`.

#### Effet surligneur fluo (titres)
```html
<span class="mark full" style="--c:var(--fluo-pink);">1.&nbsp;Une vitesse béton</span>
```
```css
.mark { position:relative; display:inline-block; padding:0 6px; z-index:1; white-space:nowrap; }
.mark::before {
  content:''; position:absolute; left:-4px; right:-2px; top:50%; bottom:-2px;
  background:var(--c, var(--fluo-yellow));
  z-index:-1;
  border-radius: 3px 5px 4px 6px / 4px 3px 5px 4px; /* bords organiques */
  transform: rotate(-0.6deg) skewX(-1.5deg);        /* léger de travers */
  opacity:0.85;
  filter:url(#roughen);                              /* feDisplacementMap pour rough */
}
/* .mark.full = même règle (moitié-bas + toute la longueur), juste padding plus généreux */
.mark.full::before { top:50%; opacity:0.82; }

/* 🔴 RÈGLE D'OR du surligneur Style 2 :
 * - Hauteur = **moitié-bas** du texte uniquement (top:50%, bottom:-2px)
 * - Longueur = **toute** la largeur du mot/expression
 * Jamais sur toute la hauteur — c'est un marqueur fluo qui passe en biais, pas une encre de fond.
 */
```

Filter global (à inclure une fois dans le doc) :
```html
<svg width="0" height="0" style="position:absolute">
  <filter id="roughen">
    <feTurbulence type="fractalNoise" baseFrequency="0.025" numOctaves="2" seed="3"/>
    <feDisplacementMap in="SourceGraphic" scale="2.5"/>
  </filter>
</svg>
```

#### Soulignement marqueur main levée (mots-clés du corps)
```html
<span class="uline">3 secondes
  <svg viewBox="0 0 100 12" preserveAspectRatio="none">
    <path d="M2 7 Q 22 3, 48 5 T 98 7" stroke="#C84444" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    <path d="M3 10 Q 30 8, 60 9 T 97 10" stroke="#C84444" stroke-width="2" fill="none" stroke-linecap="round" opacity="0.55"/>
  </svg>
</span>
```
```css
.uline { position:relative; display:inline-block; padding-bottom:6px; }
.uline svg {
  position:absolute; left:-4px; right:-4px; bottom:-10px;
  width:calc(100% + 8px); height:14px; pointer-events:none;
}
```

**Règle des couleurs marker** : varier dans la slide (2-3 couleurs différentes par slide pour le rythme visuel). Ne jamais souligner avec la même couleur que le surligneur du titre — contraste.

#### Structure type d'un carousel Style 2

```
Slide 1 — AMORCE         : "Titre, c'est ——" avec trait noir partant du texte et
                           **touchant le bord droit de la slide** (continuité visuelle
                           directe avec le tronc de l'arbre de la slide 2). Papier nu
                           (PAS de quadrillage). Phrase positionnée à **top:44%** +
                           translateY(-50%) — légèrement au-dessus du vrai centre pour
                           un équilibre visuel optique correct (le footer alourdit le bas).

                           Implémentation : conteneur flex avec `right:0` (pas right:60px),
                           le `<div>` du trait en `flex:1` mange tout l'espace restant
                           jusqu'au bord droit (x=1080).

Slide 2 — SOMMAIRE ARBRE : Pattes d'oiseau / éventail. Le trait noir vient du **bord
                           gauche** (x1=0) — il continue visuellement le trait de la
                           slide 1 quand le user swipe — et se divise en N branches
                           (1 par item). Chaque label en italic Cormorant avec 1 mot
                           surligné fluo (couleur différente par branche). Papier nu
                           (PAS de quadrillage).

Slide 3..N+2 — CONTENU   : 1 slide par item du sommaire. Papier QUADRILLÉ.
                           Bloc texte positionné à **top:440px** (≈33% du haut) — laisse
                           respirer le haut et garde un espace généreux sous le corps avant
                           le footer. Ne PAS coller au milieu (top:540) ni au bord haut.
                           Titre numéroté (« 1. … », « 2. … ») en italic 700 + surligneur fluo
                           (même couleur que la branche correspondante de la slide 2).
                           Corps : 2 paragraphes Cormorant 500, 42px, avec 2-4 mots/expressions
                           soulignées au marqueur main levée (couleurs variées).

Slide N+3 — CTA          : Papier nu (PAS de quadrillage). Logo NMF central, nom + "Agence Web",
                           message "Enregistre ce post … DM @nmf.agence", soulignements marker.
```

> **⛔ Règle de cohérence sommaire ↔ contenu** : si l'arbre de la slide 2 montre 5 branches, alors il DOIT y avoir 5 slides contenu (une par branche). Pas de regroupement, pas de raccourci. La promesse du sommaire est tenue à 100%.

#### SVG Arbre pattes d'oiseau (template)
```html
<svg viewBox="0 0 1080 760" style="position:absolute; top:50%; left:0; transform:translateY(-50%); width:1080px; height:760px;">
  <!-- Trunk horizontal du bord gauche -->
  <line x1="0" y1="380" x2="320" y2="380" stroke="#141414" stroke-width="3" stroke-linecap="round"/>
  <!-- 5 branches en éventail -->
  <line x1="320" y1="380" x2="430" y2="160" stroke="#141414" stroke-width="2.5" stroke-linecap="round"/>
  <circle cx="430" cy="160" r="7" fill="#141414"/>
  <line x1="320" y1="380" x2="500" y2="270" stroke="#141414" stroke-width="2.5" stroke-linecap="round"/>
  <circle cx="500" cy="270" r="7" fill="#141414"/>
  <line x1="320" y1="380" x2="540" y2="380" stroke="#141414" stroke-width="2.5" stroke-linecap="round"/>
  <circle cx="540" cy="380" r="7" fill="#141414"/>
  <line x1="320" y1="380" x2="500" y2="490" stroke="#141414" stroke-width="2.5" stroke-linecap="round"/>
  <circle cx="500" cy="490" r="7" fill="#141414"/>
  <line x1="320" y1="380" x2="430" y2="600" stroke="#141414" stroke-width="2.5" stroke-linecap="round"/>
  <circle cx="430" cy="600" r="7" fill="#141414"/>
</svg>
```
Pour N branches différent de 5, recalculer les positions Y des extrémités en éventail symétrique autour de y=380.

#### Logo Style 2

**Coin haut-gauche de TOUTES les slides** : `/assets/logo-nmf-symbol.png` (symbole transparent seul).
```html
<img class="nmf-corner-logo" src="/assets/logo-nmf-symbol.png" alt="NMF">
```
Taille 48×48px, top:42px, left:42px, z-index 30. **JAMAIS** `logo-nmf.png` (fond noir).

**Slide finale CTA — logo CENTRAL** : `/assets/logo-nmf-agence-web.png` (symbole noir + texte « NMF » + « AGENCE WEB » sous-titre, combiné en 1 PNG transparent).
```html
<div style="position:absolute; top:50%; left:0; right:0; transform:translateY(-50%); text-align:center; z-index:5;">
  <img src="/assets/logo-nmf-agence-web.png" alt="NMF Agence Web"
       style="width:auto; max-width:520px; height:auto; max-height:380px; object-fit:contain;">
  <!-- Texte de fin (enregistre + DM) immédiatement sous le logo -->
  <div style="margin-top:50px; padding:0 90px; ...">...</div>
</div>
```
> **🔴 RÈGLE STYLE 2 — Slide finale** : le logo combiné `logo-nmf-agence-web.png` est centré PILE au milieu de la slide (via `top:50% + translateY(-50%)`), et le texte de fin (« Enregistre ce post », « DM @nmf.agence ») s'affiche directement EN DESSOUS dans le même bloc centré. Pas de titre supplémentaire, pas de répétition du nom NMF — il est déjà dans le logo.

#### Footer Style 2 (sobre, pas de cercle)
```html
<div class="footer-nmf">
  <div>NMF AGENCE WEB</div>
  <div>BORDEAUX <span class="dot"></span> NÎMES</div>
</div>
```
Pas de logo cercle "N" (Style 1) — juste du texte DM Sans uppercase 12px letter-spacing:3px, couleur muted.

---

### Éléments récurrents identitaires (Style 1)
```
Numérotation    : "NMF · 02/03" ou "01 / 05" — DM Sans 500, muted
Bullet point    : • violet #7B4FE0 avant les labels
Ligne déco      : —— violet 2px avant les labels catégorie
Footer slide    : "NMF AGENCE WEB" à gauche, "BORDEAUX · NÎMES" à droite
Logo NMF        : OBLIGATOIRE en haut à gauche de CHAQUE slide via <img src="/assets/logo-nmf-symbol.png" class="nmf-corner-logo" alt="NMF">. Garder aussi le footer avec logo cercle + handle.
S�parateur bas  : — — — avec un trait violet au centre (slide finale)
```

---

## Tailles de texte (v2 — corrigees)

```
Titre principal : 88-100px  — Cormorant Garamond 700
Italic accent   : meme taille, font-style:italic, font-weight:400, color:#7B4FE0
Corps de texte  : 32-36px   — DM Sans 300 (light), line-height:1.7
                              JAMAIS en dessous de 30px
EN VRAI label   : 13px uppercase DM Sans letter-spacing:3px
EN VRAI texte   : 26px italic Cormorant Garamond line-height:1.65
Numerotation    : 14px DM Sans letter-spacing:3px
Footer          : 11-12px DM Sans uppercase
Numero filigrane: 360-380px Cormorant Garamond italic opacity:0.04
```

Regle d or densite : max 2 paragraphes corps + 1 bloc EN VRAI par slide.
Chaque paragraphe = 1-2 lignes max. Espacement genereux entre blocs (60-70px).

---

## Format des Slides

### Dimensions Instagram standard
```
Portrait (4:5) : 1080 × 1350 px  ← FORMAT PRINCIPAL NMF
Carré (1:1)    : 1080 × 1080 px  ← si demandé
```
**NMF utilise principalement le format portrait 4:5 (1080×1350)**

### Structure & nombre de slides — DÉPEND DU STYLE

#### STYLE 1 — ÉDITORIAL NMF : viser 3-4 slides
Le format éditorial est dense — chaque slide est un coup. Garder court :
```
Slide 1 — COVER      : Titre provocateur + sous-titre + "SWIPE →" + logo
Slide 2 — DIAGNOSTIC : Le problème exposé (liste rapide si plusieurs items)
Slide 3 — IMPACT     : Conséquences chiffrées / preuve / récap
Slide 4 — CTA        : Offre, handle @nmf.agence, logo + villes
```
Variantes : 3 slides (Cover + Contenu + CTA) pour sujet focused, 4 slides max pour sujet riche.

#### STYLE 2 — PAPIER-MARKER : autant de slides que de thèmes au sommaire
Le format papier-marker a une **structure narrative à sommaire annoncé**. Le nombre de slides dépend du sujet :
```
Slide 1     — AMORCE   : "Titre, c'est ——"
Slide 2     — SOMMAIRE : arbre pattes d'oiseau avec N branches
Slide 3..N+2 — CONTENU  : 1 slide par branche du sommaire (PAS de regroupement)
Slide N+3   — CTA      : enregistre + DM
```
Total = **N + 3** slides où N = nombre d'items du sommaire.

> ⛔ **Cohérence obligatoire** : si l'arbre montre 5 branches, faire 5 slides contenu. Si 3 branches, 3 slides. Le user a explicitement précisé : « toujours autant de slides que de thèmes abordés ». Ne JAMAIS condenser.

> ⚠️ **Pas de plafond strict pour Style 2** : un sujet à 6 thèmes = 9 slides. Instagram en accepte jusqu'à 20. Préférer 5-7 thèmes max pour rester lisible, mais respecter la promesse du sommaire avant tout.

---

## Workflow de Génération

### Étape 1 — Qualifier la demande (DEMANDER LE STYLE EN PREMIER)

**🔴 OBLIGATOIRE** : avant toute génération, si le user n'a pas explicitement précisé le style, **POSER LA QUESTION** :
> « Quel style tu veux ? **1.** Éditorial NMF (1A clair / 1B sombre) · **2.** Papier-Marker (cahier d'écolier surligné) ? »

Puis identifier :
- **Sujet** (tips, offre, étude de cas, pédagogie web, maintenance…)
- **Style** : 1A (éditorial clair) · 1B (éditorial sombre) · 2 (papier-marker)
- **Nombre de slides** :
  - Style 1 → 3-4 slides max (cover + 1-2 contenu + CTA)
  - Style 2 → cover + sommaire + **autant de slides contenu que de thèmes au sommaire** + CTA = (N+3) slides
- **Ton** : tutoiement direct (prospects indépendants) ou vouvoiement (pro/entreprises)

### Étape 2 — Structurer le contenu façon NMF

**Formules d'accroches NMF** (à réutiliser comme inspiration) :
```
"X raisons d'avoir un site web en [année]"
"Ton [truc] n'est pas ton business."
"Ce que personne n'explique sur [sujet]"
"[Mot fort]. [Mot fort]. [Conséquence]."
"Pourquoi [action] te coûte des clients chaque jour"
```

**Structure d'une slide contenu NMF** :
```
— LABEL CATÉGORIE (DM Sans uppercase violet)
[numéro géant filigrane coin droit]
Titre fort en serif / *mot-clé en italic violet*.
──── [trait violet]

Corps en DM Sans : 2-3 phrases max, 1 stat en gras si possible.

┌ EN VRAI                                   ┐
│ Exemple concret ou anecdote en italic.    │
└───────────────────────────────────────────┘
```

### Étape 3 — Générer le HTML interactif

Produire un **artifact HTML** avec :
- Viewer carousel interactif (navigation clavier ←→ + clic)
- Toutes les slides en 1080×1350px (portrait) scalées à ~35%
- Logo NMF encodé ou généré en SVG inline
- Fonts Google importées (Cormorant Garamond + DM Sans)
- Tous les éléments identitaires NMF présents
- **Bloc « Description Instagram »** sous le viewer avec la caption complète + bouton "Copier" (cf. Étape 4)

### Étape 4 — TOUJOURS générer la description Instagram

> **⛔ RÈGLE ABSOLUE : aucun carousel n'est livré sans sa caption Instagram.**
> La caption est intégrée dans le HTML sous le viewer, avec un bouton "Copier la description" pour la coller directement dans Instagram.

**Structure de la caption NMF** :

```
[Hook 1 ligne — accroche émotionnelle ou paradoxale, taggable comme aperçu feed]

[Vide]

[Sous-titre 1 ligne — précise le contenu du carousel]

[Vide]

[Liste rapide avec → puces, 3-5 items max, miroir du carousel]

[Vide]

[1 phrase d'impact / chiffre / preuve sociale]

[Vide]

📌 [CTA principal — celui du calendrier, ex: "Sauvegardez ce post pour..."]

[Vide]

[CTA secondaire — DM, lien bio, audit gratuit]

⸻

[12 hashtags : 3 larges · 4 moyens · 4 nichés · 1 marque]
```

**Règles de la caption** :
- **150-220 mots max** corps de texte (sans hashtags)
- **Tu / vous** selon le post (vouvoiement pour TPE/pro, tutoiement pour indépendants)
- **Émojis avec parcimonie** : 📌 pour CTA principal, → pour listes, ⸻ comme séparateur avant hashtags
- **Pas de hashtags inline** dans le corps — tous regroupés à la fin
- **Hashtags** : piocher dans la banque officielle (cf. `D:\projets\carousels-insta\src\data\calendrier.json` → `hashtags`). Combo 12 = 3 larges + 4 moyens + 4 nichés + 1 marque. Choisir les plus pertinents au sujet.
- **Première ligne = hook** : c'est elle qui s'affiche dans le feed Instagram avant le « ... voir plus ». Doit accrocher seule.

**Intégration dans le HTML** : ajouter sous le viewer un bloc fixe :

```html
<section class="caption-block">
  <header>
    <span class="caption-tag">DESCRIPTION INSTAGRAM</span>
    <button class="caption-copy" onclick="copyCaption()">📋 Copier la description</button>
  </header>
  <pre class="caption-body" id="caption-text">...le texte complet de la caption ici...</pre>
</section>
```

Style minimal recommandé pour le bloc :
- Largeur identique au viewer (calc(--w * --sc))
- Fond `var(--vbg)` ou blanc, bordure violet subtile
- `font-family: 'DM Sans'`, taille 14-16px, line-height 1.65
- `<pre>` ou `white-space: pre-wrap` pour préserver les sauts de ligne
- Bouton de copie : `navigator.clipboard.writeText(document.getElementById('caption-text').textContent)`

**RÈGLE ABSOLUE** : Chaque slide doit avoir :
1. Le **logo NMF en haut à gauche** via `<img class="nmf-corner-logo" src="/assets/logo-nmf-symbol.png" alt="NMF">` (présent sur 100% des slides, y compris cover et CTA)
2. La numérotation (ex: `• NMF · 02/05 •`)
3. Le footer avec logo NMF + villes ou handle
4. Le mot-clé principal en italic violet dans le titre

**INTERDIT** :
- Pas de coins brackets `⌐ ¬` aux angles des slides — la DA NMF n'en utilise plus.
- **Aucune inscription / texte / label dans le coin haut-gauche** des slides — la zone est réservée au logo `<img class="nmf-corner-logo">` seul. Si une slide a besoin d'une meta « NMF AGENCE WEB » ou similaire, la placer en haut au centre (slide-num) ou en haut à droite, jamais à gauche.

---

## Template HTML Complet — Style NMF

```html
<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<style>
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500;1,600&family=DM+Sans:wght@300;400;500&display=swap');

:root {
  --v:    #7B4FE0;
  --vc:   #9B7FEB;
  --vbg:  #EDE8F8;
  --bg:   #F5F0E6;
  --dark: #1A1A1A;
  --txt:  #1A1A1A;
  --mut:  #6B6B6B;
  --w:    1080px;
  --h:    1350px;
  --sc:   0.34;
}
* { margin:0; padding:0; box-sizing:border-box; }
body { background:#111; display:flex; flex-direction:column; align-items:center; padding:24px 12px; gap:16px; font-family:'DM Sans',sans-serif; }

.sc-wrap {
  width:calc(var(--w)*var(--sc));
  height:calc(var(--h)*var(--sc));
  position:relative; overflow:hidden;
  border-radius:8px;
  box-shadow:0 8px 40px rgba(0,0,0,0.5);
  cursor:pointer;
}
.sc-inner {
  width:var(--w); height:var(--h);
  transform:scale(var(--sc));
  transform-origin:top left;
  position:absolute; top:0; left:0;
}
.slide {
  width:1080px; height:1350px;
  position:absolute; top:0; left:0;
  display:none; flex-direction:column;
  font-family:'Cormorant Garamond','Georgia',serif;
  overflow:hidden;
}
.slide.on { display:flex; }

/* Numérotation top */
.slide-num {
  position:absolute; top:44px;
  left:50%; transform:translateX(-50%);
  font-size:14px; letter-spacing:3px;
  font-family:'DM Sans',sans-serif;
  color:var(--mut);
}
.dark .slide-num { color:rgba(255,255,255,0.4); }

/* Numéro géant filigrane */
.big-num {
  position:absolute; right:50px; top:60px;
  font-size:340px; line-height:1;
  font-family:'Cormorant Garamond',serif;
  font-style:italic;
  color:rgba(0,0,0,0.05);
  pointer-events:none; user-select:none;
}
.dark .big-num { color:rgba(255,255,255,0.04); }

/* Label catégorie */
.cat-label {
  display:flex; align-items:center; gap:10px;
  font-size:13px; letter-spacing:3px;
  font-family:'DM Sans',sans-serif;
  color:var(--v); text-transform:uppercase;
  margin-bottom:28px;
}
.cat-dash {
  display:inline-block; width:28px; height:2px;
  background:var(--v);
}

/* Titre principal */
.title-xl {
  font-size:90px; font-weight:700;
  line-height:1.05; color:var(--dark);
  letter-spacing:-1px;
}
.dark .title-xl { color:#F0EDE8; }
.title-italic { font-style:italic; font-weight:400; color:var(--v); }

/* Séparateur violet sous titre */
.title-sep {
  width:44px; height:3px;
  background:var(--v);
  margin:28px 0 36px;
}

/* Corps texte */
.body-text {
  font-size:26px; line-height:1.65;
  font-family:'DM Sans',sans-serif;
  color:var(--dark); font-weight:400;
}
.dark .body-text { color:rgba(240,237,232,0.8); }
.body-bold { font-weight:700; color:var(--dark); }
.dark .body-bold { color:#F0EDE8; }

/* Encadré EN VRAI */
.en-vrai {
  margin-top:40px;
  padding:28px 32px;
  background:var(--vbg);
  border-left:3px solid var(--v);
  border-radius:0 8px 8px 0;
}
.en-vrai-label {
  font-size:12px; letter-spacing:3px;
  font-family:'DM Sans',sans-serif;
  color:var(--v); text-transform:uppercase;
  margin-bottom:12px;
}
.en-vrai-text {
  font-size:20px; font-style:italic;
  line-height:1.6; color:var(--dark);
  font-family:'Cormorant Garamond',serif;
}

/* Footer */
.footer-nmf {
  position:absolute;
  bottom:0; left:0; right:0;
  padding:20px 44px;
  display:flex; align-items:center;
  justify-content:space-between;
  border-top:1px solid rgba(0,0,0,0.1);
}
.dark .footer-nmf { border-top:1px solid rgba(255,255,255,0.1); }
.footer-left {
  display:flex; align-items:center; gap:12px;
  font-size:12px; letter-spacing:2px;
  font-family:'DM Sans',sans-serif;
  color:var(--mut); text-transform:uppercase;
}
.dark .footer-left { color:rgba(255,255,255,0.35); }
.footer-right {
  font-size:12px; letter-spacing:2px;
  font-family:'DM Sans',sans-serif;
  color:var(--mut); text-transform:uppercase;
}
.dark .footer-right { color:rgba(255,255,255,0.35); }

/* Logo NMF cercle */
.logo-nmf {
  width:32px; height:32px;
  border-radius:50%;
  border:1.5px solid var(--mut);
  display:flex; align-items:center; justify-content:center;
  font-size:12px; font-weight:700; color:var(--mut);
  font-family:'DM Sans',sans-serif;
}
.dark .logo-nmf { border-color:rgba(255,255,255,0.35); color:rgba(255,255,255,0.35); }

/* Logo NMF en haut à gauche de chaque slide (OBLIGATOIRE) */
/* Affiché tel quel — pas de crop circulaire, pas de fond, le PNG respire */
.nmf-corner-logo {
  position: absolute;
  top: 40px; left: 40px;
  width: 44px; height: 44px;
  object-fit: contain;
  z-index: 10;
  pointer-events: none;
}

/* Navigation */
.nav { display:flex; align-items:center; gap:12px; }
.nav-btn {
  background:rgba(255,255,255,0.08);
  border:1px solid rgba(255,255,255,0.15);
  color:rgba(255,255,255,0.7);
  padding:9px 20px; border-radius:6px;
  cursor:pointer; font-size:13px;
  font-family:'DM Sans',sans-serif;
  transition:all .18s;
}
.nav-btn:hover { background:rgba(123,79,224,0.3); border-color:rgba(123,79,224,0.5); }
.dots { display:flex; gap:5px; }
.dot {
  width:6px; height:6px; border-radius:50%;
  background:rgba(255,255,255,0.2); cursor:pointer;
  transition:all .2s;
}
.dot.on { background:var(--v); width:20px; border-radius:3px; }
.ctr { font-size:11px; color:rgba(255,255,255,0.3); font-family:'DM Sans',sans-serif; }
</style>
</head>
<body>
<div class="sc-wrap" onclick="next()">
  <div class="sc-inner" id="si">
    <!-- Slides ici -->
  </div>
</div>

<div class="nav">
  <button class="nav-btn" onclick="prev();event.stopPropagation()">←</button>
  <div class="dots" id="dots"></div>
  <button class="nav-btn" onclick="next();event.stopPropagation()">→</button>
</div>
<div class="ctr" id="ctr">1 / N</div>

<script>
let cur=0;
const slides=document.querySelectorAll('.slide');
const total=slides.length;
const dotsEl=document.getElementById('dots');
const ctrEl=document.getElementById('ctr');
slides.forEach((_,i)=>{
  const d=document.createElement('div');
  d.className='dot'+(i===0?' on':'');
  d.onclick=e=>{e.stopPropagation();goTo(i)};
  dotsEl.appendChild(d);
});
function goTo(n){
  slides[cur].classList.remove('on');
  dotsEl.children[cur].classList.remove('on');
  cur=(n+total)%total;
  slides[cur].classList.add('on');
  dotsEl.children[cur].classList.add('on');
  ctrEl.textContent=(cur+1)+' / '+total;
}
function prev(){goTo(cur-1);}
function next(){goTo(cur+1);}
document.addEventListener('keydown',e=>{
  if(e.key==='ArrowRight')next();
  if(e.key==='ArrowLeft')prev();
});
slides[0].classList.add('on');
ctrEl.textContent='1 / '+total;
</script>
</body>
</html>
```

---

## Templates de Slides NMF

> **Style 2 (Papier-Marker)** : pas de templates inline ici — copier intégralement le fichier de référence `D:\projets\carousels-insta\public\carousels\2026-05-17-site-qui-vend.html` puis adapter le contenu. Tout est dedans (textures papier, quadrillage 5mm, surligneur, soulignements main, arbre pattes d'oiseau, caption block).

### COVER — Style 1B (Sombre)
```html
<div class="slide dark" style="background:linear-gradient(160deg,#0F0F18 0%,#1A1A1A 55%,#1F1530 100%); justify-content:center; align-items:center; text-align:center;">
  <img class="nmf-corner-logo" src="/assets/logo-nmf-symbol.png" alt="NMF">
  <!-- Orbs violet flous pour la profondeur -->
  <div style="position:absolute;top:-100px;right:-100px;width:520px;height:520px;
    background:radial-gradient(circle,rgba(123,79,224,0.22) 0%,transparent 65%);pointer-events:none;"></div>
  <div style="position:absolute;bottom:-80px;left:-80px;width:420px;height:420px;
    background:radial-gradient(circle,rgba(155,127,235,0.14) 0%,transparent 60%);pointer-events:none;"></div>

  <!-- Label -->
  <div style="position:absolute;top:80px;left:50%;transform:translateX(-50%);
    font-size:13px;letter-spacing:4px;color:rgba(255,255,255,0.4);
    font-family:'DM Sans',sans-serif;white-space:nowrap;">
    — VÉRITÉ BUSINESS —
  </div>

  <!-- Titre massif centré -->
  <div style="padding:120px 80px 0;text-align:center;">
    <div style="font-size:120px;font-weight:700;line-height:1.0;color:#F0EDE8;
      font-family:'Cormorant Garamond',serif;letter-spacing:-2px;">
      Ton <span style="text-decoration:line-through;opacity:0.5">Insta</span><br>
      n'est <span style="font-style:italic;color:var(--v)">pas</span><br>
      ton <span style="font-style:italic;color:rgba(240,237,232,0.6)">business</span>.
    </div>
    <div style="margin-top:48px;font-size:22px;line-height:1.6;
      color:rgba(240,237,232,0.55);font-family:'DM Sans',sans-serif;
      max-width:700px;margin-left:auto;margin-right:auto;">
      Pourquoi rester uniquement sur les réseaux<br>te coûte des clients chaque jour.
    </div>
    <!-- Bouton swipe -->
    <div style="margin-top:64px;display:inline-block;
      padding:16px 40px;border:1.5px solid rgba(255,255,255,0.25);
      border-radius:100px;font-size:15px;letter-spacing:3px;
      color:rgba(255,255,255,0.6);font-family:'DM Sans',sans-serif;">
      → SWIPE
    </div>
  </div>

  <!-- Footer -->
  <div class="footer-nmf">
    <div class="footer-left"><div class="logo-nmf">N</div>NMF Agence Web</div>
    <div class="footer-right">@nmf.agence</div>
  </div>
</div>
```

### COVER — Style Éditorial Clair
```html
<div class="slide" style="background:linear-gradient(145deg,#F5F0E6 0%,#FAF7F2 45%,#EDE8F8 100%); justify-content:center;">
  <img class="nmf-corner-logo" src="/assets/logo-nmf-symbol.png" alt="NMF">
  <!-- Orbs violet flous pour la profondeur -->
  <div style="position:absolute;top:-80px;right:-80px;width:520px;height:520px;
    background:radial-gradient(circle,rgba(155,127,235,0.20) 0%,transparent 65%);pointer-events:none;"></div>
  <div style="position:absolute;bottom:-100px;left:-100px;width:480px;height:480px;
    background:radial-gradient(circle,rgba(155,127,235,0.12) 0%,transparent 60%);pointer-events:none;"></div>

  <!-- Header -->
  <div style="position:absolute;top:62px;left:50%;transform:translateX(-50%);
    font-size:12px;letter-spacing:4px;color:var(--mut);
    font-family:'DM Sans',sans-serif;white-space:nowrap;">
    — NMF AGENCE · ÉDITION 2026 —
  </div>

  <!-- Titre centré -->
  <div style="padding:0 80px;text-align:center;margin-top:80px;">
    <div style="font-size:115px;font-weight:700;line-height:1.05;color:var(--dark);
      letter-spacing:-2px;font-family:'Cormorant Garamond',serif;">
      3 raisons<br>d'avoir un<br>
      <span style="font-style:italic;color:var(--v)">site web</span> en<br>2026
    </div>
    <div style="margin-top:48px;font-size:22px;color:var(--mut);
      font-family:'DM Sans',sans-serif;line-height:1.6;">
      Parce qu'exister en ligne n'est plus une option —<br>c'est le point de départ.
    </div>
  </div>

  <!-- SWIPE bas -->
  <div style="position:absolute;bottom:90px;left:50%;transform:translateX(-50%);
    font-size:13px;letter-spacing:3px;color:var(--mut);
    font-family:'DM Sans',sans-serif;white-space:nowrap;">
    SWIPE ——→
  </div>

  <div class="footer-nmf">
    <div class="footer-left"><div class="logo-nmf">N</div>NMF Agence</div>
    <div class="footer-right">nmf-agence.com</div>
  </div>
</div>
```

### SLIDE CONTENU — Style Éditorial
```html
<div class="slide" style="background:linear-gradient(155deg,#FAF7F2 0%,#F5F0E6 50%,#EDE8F8 100%); padding:100px 80px 120px;">
  <img class="nmf-corner-logo" src="/assets/logo-nmf-symbol.png" alt="NMF">
  <div style="position:absolute;top:0;left:0;width:520px;height:520px;
    background:radial-gradient(circle at 0% 0%,rgba(155,127,235,0.16) 0%,transparent 60%);pointer-events:none;"></div>
  <div style="position:absolute;bottom:0;right:0;width:420px;height:420px;
    background:radial-gradient(circle at 100% 100%,rgba(123,79,224,0.12) 0%,transparent 60%);pointer-events:none;"></div>
  <div class="slide-num">• NMF · 02/05 •</div>
  <div class="big-num">01</div>

  <div style="margin-top:80px;">
    <div class="cat-label"><span class="cat-dash"></span>Raison n°01</div>

    <div class="title-xl">
      Tu loues.<br>
      Tu ne <span class="title-italic">possèdes</span><br>
      rien.
    </div>

    <div class="title-sep"></div>

    <div class="body-text">
      Demain Instagram suspend ton compte,<br>change son algo, ou disparaît.
    </div>
    <div class="body-text" style="margin-top:24px;">
      <span class="body-bold">Tu perds tout.</span> Audience, contenu, clients.
    </div>

    <div class="en-vrai">
      <div class="en-vrai-label">EN VRAI</div>
      <div class="en-vrai-text">
        Ton site, c'est ton terrain. Personne ne peut te le retirer.
        Les réseaux changent les règles ; ton site, c'est toi qui les écris.
      </div>
    </div>
  </div>

  <div class="footer-nmf">
    <div class="footer-left"><div class="logo-nmf">N</div>NMF Agence</div>
    <div class="footer-right">BORDEAUX · NÎMES</div>
  </div>
</div>
```

### SLIDE LISTE — Style Clair avec items numérotés
```html
<div class="slide" style="background:linear-gradient(180deg,#F0E8F5 0%,#F5F0E6 35%,#FAF7F2 100%); padding:80px 70px 120px;">
  <img class="nmf-corner-logo" src="/assets/logo-nmf-symbol.png" alt="NMF">
  <div style="position:absolute;top:0;left:0;right:0;height:300px;
    background:linear-gradient(180deg,rgba(155,127,235,0.22) 0%,transparent 100%);pointer-events:none;"></div>
  <div style="position:absolute;bottom:0;right:0;width:380px;height:380px;
    background:radial-gradient(circle,rgba(123,79,224,0.10) 0%,transparent 65%);pointer-events:none;"></div>
  <div class="slide-num">• NMF · 02/02 •</div>

  <!-- Dégradé subtil en haut -->
  <div style="position:absolute;top:0;left:0;right:0;height:300px;
    background:linear-gradient(180deg,rgba(155,127,235,0.15) 0%,transparent 100%);"></div>

  <div style="position:relative;margin-top:60px;">
    <div class="cat-label" style="margin-bottom:20px;"><span class="cat-dash"></span>QUATRE RAISONS</div>
    <div class="title-xl" style="font-size:80px;margin-bottom:48px;">
      Ce qui les fait<br><span class="title-italic">vraiment fuir.</span>
    </div>

    <!-- Items -->
    <div style="display:flex;flex-direction:column;gap:2px;">
      <div style="padding:32px 36px;background:white;border-radius:8px;">
        <div style="display:flex;align-items:flex-start;gap:24px;">
          <div style="font-size:48px;font-style:italic;color:var(--v);
            opacity:0.6;line-height:1;min-width:60px;">01</div>
          <div>
            <div style="font-size:11px;letter-spacing:3px;color:var(--v);
              font-family:'DM Sans',sans-serif;margin-bottom:8px;">VITESSE</div>
            <div style="font-size:24px;color:var(--dark);margin-bottom:6px;">
              Le site met trop de temps à charger</div>
            <div style="font-size:18px;color:var(--mut);font-family:'DM Sans',sans-serif;">
              Au-delà de <strong style="color:var(--dark)">3 secondes</strong>, 
              plus d'un visiteur sur deux part.</div>
          </div>
        </div>
      </div>
      <!-- Répéter pour items 02, 03... -->
    </div>
  </div>

  <div class="footer-nmf">
    <div class="footer-left"><div class="logo-nmf">N</div>NMF · Studio</div>
    <div class="footer-right">02 / 02</div>
  </div>
</div>
```

### SLIDE CTA / OFFRES — Finale
```html
<div class="slide" style="background:linear-gradient(140deg,#FAF7F2 0%,#F5F0E6 40%,#EDE8F8 100%); padding:80px 64px 120px;">
  <img class="nmf-corner-logo" src="/assets/logo-nmf-symbol.png" alt="NMF">
  <div style="position:absolute;top:0;right:0;width:520px;height:520px;
    background:radial-gradient(circle,rgba(155,127,235,0.28) 0%,transparent 70%);pointer-events:none;"></div>
  <div style="position:absolute;bottom:-60px;left:-60px;width:420px;height:420px;
    background:radial-gradient(circle,rgba(123,79,224,0.15) 0%,transparent 65%);pointer-events:none;"></div>

  <!-- Blob déco -->
  <div style="position:absolute;top:0;right:0;width:400px;height:400px;
    background:radial-gradient(circle,rgba(155,127,235,0.2) 0%,transparent 70%);
    pointer-events:none;"></div>

  <!-- Top meta -->
  <div style="position:absolute;top:44px;left:64px;font-size:11px;letter-spacing:3px;
    color:var(--v);font-family:'DM Sans',sans-serif;">• NMF AGENCE WEB</div>
  <div style="position:absolute;top:44px;right:64px;font-size:11px;letter-spacing:3px;
    color:var(--mut);font-family:'DM Sans',sans-serif;">FIN / 07</div>

  <div style="margin-top:60px;position:relative;">
    <div class="cat-label"><span>→</span> NOS OFFRES TTC · CLÉ EN MAIN</div>
    <div class="title-xl" style="font-size:96px;margin-bottom:40px;">
      Trois offres,<br>tout <span class="title-italic">inclus</span>.
    </div>

    <!-- Offre principale -->
    <div style="background:white;border-radius:12px;padding:32px 36px;margin-bottom:16px;
      box-shadow:0 2px 20px rgba(0,0,0,0.06);">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
        <div style="font-style:italic;font-size:30px;color:var(--v);
          font-family:'Cormorant Garamond',serif;">Site Vitrine</div>
        <div style="background:var(--v);color:white;padding:6px 16px;border-radius:4px;
          font-size:11px;letter-spacing:2px;font-family:'DM Sans',sans-serif;">POPULAIRE</div>
      </div>
      <div style="font-size:64px;font-style:italic;color:var(--v);
        font-family:'Cormorant Garamond',serif;line-height:1;">
        299 € <span style="font-size:28px;color:var(--mut)">+ 29 €/mois</span>
      </div>
      <div style="font-size:12px;letter-spacing:2px;color:var(--mut);
        font-family:'DM Sans',sans-serif;margin-top:8px;">
        CRÉATION UNIQUE · MAINTENANCE MENSUELLE</div>
    </div>

    <!-- 2 offres secondaires -->
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:32px;">
      <div style="background:white;border-radius:12px;padding:24px;box-shadow:0 2px 20px rgba(0,0,0,0.06);">
        <div style="font-style:italic;font-size:24px;color:var(--v);
          font-family:'Cormorant Garamond',serif;margin-bottom:8px;">Réservation</div>
        <div style="font-size:40px;font-style:italic;color:var(--v);
          font-family:'Cormorant Garamond',serif;">499 €</div>
        <div style="font-size:16px;color:var(--mut);font-family:'DM Sans',sans-serif;">+ 45 €/mois</div>
      </div>
      <div style="background:white;border-radius:12px;padding:24px;box-shadow:0 2px 20px rgba(0,0,0,0.06);">
        <div style="font-style:italic;font-size:24px;color:var(--v);
          font-family:'Cormorant Garamond',serif;margin-bottom:8px;">E-commerce</div>
        <div style="font-size:40px;font-style:italic;color:var(--v);
          font-family:'Cormorant Garamond',serif;">499 €</div>
        <div style="font-size:16px;color:var(--mut);font-family:'DM Sans',sans-serif;">+ 49 €/mois</div>
      </div>
    </div>

    <!-- CTA handle -->
    <div style="text-align:center;">
      <div style="font-size:13px;letter-spacing:3px;color:var(--mut);
        font-family:'DM Sans',sans-serif;margin-bottom:12px;">→ ON DÉMARRE QUAND ?</div>
      <div style="font-size:60px;font-style:italic;color:var(--v);
        font-family:'Cormorant Garamond',serif;">@nmf.agence</div>
    </div>
  </div>

  <div class="footer-nmf">
    <div class="footer-left">nmf-agence.com</div>
    <div class="footer-right">BORDEAUX · NÎMES</div>
  </div>
</div>
```

---

## Règles de Génération — Checklist NMF

### Identité obligatoire sur chaque slide (TOUS styles)
- [ ] Logo `<img src="/assets/logo-nmf-symbol.png">` en haut à gauche (PNG transparent, JAMAIS `logo-nmf.png` qui a un fond noir)
- [ ] Numérotation `NMF · 0X / 0Y` en top center
- [ ] Footer avec identifiant NMF + ville/handle
- [ ] Pas de brackets `⌐ ¬` aux coins (retirés de la DA)
- [ ] Pas d'inscription dans le coin haut-gauche (réservé au logo)

### 🔴 Scripts obligatoires en fin de body (TOUS carousels, sinon l'éditeur de `/edit` ne marche pas)
À ajouter dans cet ordre EXACT juste avant `</body>` :
```html
<!-- Éditeur inline + export PNG (utilisés par /edit et /galerie) -->
<script src="/assets/carousel-editor.js"></script>
<script src="/assets/export-png.js"></script>
```
Sans ces scripts :
- la galerie `/galerie` montre le carousel mais l'édition est désactivée
- l'export PNG depuis le dashboard est cassé (`window.__nmfExport` indéfini)
- le bouton « Éditer » n'a aucun effet visible

### Checklist Style 1 — Éditorial NMF
- [ ] Titres Cormorant Garamond Bold (700)
- [ ] Mots-clés accent en Cormorant Garamond Italic 400 + couleur `#7B4FE0`
- [ ] Labels en DM Sans Uppercase letter-spacing 3px
- [ ] Corps en DM Sans 400
- [ ] Fond en dégradé diagonal + orbs violet flous (jamais aplat plat)
- [ ] Numéro géant filigrane (slides contenu)
- [ ] Bloc "EN VRAI" ou citation italic sur les slides pédagogiques
- [ ] 3-4 slides max
- [ ] Footer avec logo cercle "N"

### Checklist Style 2 — Papier-Marker
- [ ] 4 calques texture papier : `.paper-bg` + `.paper-fibers` + `.paper-noise` (+ `.grid-bg` sur slides contenu uniquement)
- [ ] Quadrillage 40px (5mm) avec lignes principales 200px sur slides contenu — z-index:2 pour passer au-dessus des textures
- [ ] Slide 1 (amorce) et Slide 2 (sommaire arbre) et Slide finale CTA : papier NU, PAS de quadrillage
- [ ] Slides contenu : quadrillage activé
- [ ] Titres en Cormorant Garamond ITALIC 700 (toujours italic, c'est la signature)
- [ ] Corps en Cormorant Garamond 500 (PAS DM Sans)
- [ ] Surligneur fluo sur tous les titres de slides contenu (1 couleur par slide, cohérente avec la branche du sommaire)
- [ ] Soulignements marker main levée sur 2-4 mots/expressions par slide contenu (couleurs variées)
- [ ] Arbre pattes d'oiseau SVG sur slide 2 (trait noir bord gauche → branches en éventail)
- [ ] Filter SVG `#roughen` défini une fois en haut du body
- [ ] N slides contenu = N branches du sommaire (cohérence stricte)
- [ ] Footer texte sobre (PAS de logo cercle "N", juste DM Sans uppercase 12px)

### Ton NMF (TOUS styles)
- [ ] Direct, provocateur mais professionnel
- [ ] Chiffres concrets quand possible (90%, 3 secondes, 299€…)
- [ ] Anecdotes / exemples concrets
- [ ] Sous-titre / phrase d'amorce qui donne envie de swiper

### Caption Instagram (TOUJOURS — voir Étape 4)
- [ ] Bloc `<section class="caption-block">` sous le viewer
- [ ] Bouton « Copier la description » fonctionnel
- [ ] Hook 1 ligne + sous-titre + liste avec → + impact + 📌 CTA + ⸻ + 12 hashtags

---

## Sujets Récurrents NMF

Carousels déjà faits à éviter de répéter trop :
- "3 raisons d'avoir un site web" ✓
- "Ton Insta n'est pas ton business" ✓
- "Pourquoi un site nécessite une maintenance" ✓
- "On voit le résultat final mais rarement..." ✓

Sujets à explorer :
- "X signes que ton site perd des clients"
- "Ce qu'on fait dans les 48h de création"
- "SEO local : comment apparaître sur Google Maps"
- "Ton site en 3 pages ou 10 pages ?"
- "Avant/après : refonte d'un site client"
- "Les questions à poser à ton agence web"
- "Pourquoi les photos pro changent tout"
