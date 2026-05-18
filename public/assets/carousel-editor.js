// NMF Carousel Editor v3 — édition complète façon Canva
// • Détection SMART : tout texte de chaque slide devient éditable (titres inline-styled compris)
// • Preview fluide : --sc recalculée selon viewport (gros par défaut)
// • Inspecteur riche : taille, line-height, letter-spacing, text-align, gras/italic/italic-violet,
//   palette NMF, fond de slide, +/− fine, copier le style
// • Undo/redo (60 snapshots), raccourcis clavier (Ctrl+E/Z/Y/S/B/I/Shift+V)
// • Sauvegarde disque via POST /save-carousel (sinon localStorage)
// • Hook export PNG : tout l'UI éditeur disparaît pendant html2canvas
// • Click hors slide en édition ne change plus de slide (onclick="next()" neutralisé)
(function () {
  'use strict';

  const VIOLET       = '#7B4FE0';
  const VIOLET_LIGHT = '#9B7FEB';
  const STORAGE_KEY  = `nmf:carousel-edits:${location.pathname}`;
  const BRIDGE_URL   = 'http://localhost:3738';
  const HISTORY_MAX  = 60;

  // Classes à exclure de l'édition (décorations / nav / brand fixe)
  const SKIP_CLASSES = ['bk','big-num','logo-nmf','sc-wrap','sc-inner','nav','dot','dots','ctr',
                         'caption-block','nmf-ed-bar','nmf-ed-inspector','nmf-ed-section','nmf-ed-btn',
                         'nmf-ed-controls','nmf-ed-divider','nmf-ed-status','nmf-ed-range','nmf-ed-display',
                         'nmf-ed-palette','nmf-ed-swatch','nmf-ed-target','nmf-ed-row','nmf-ed-section-title',
                         'nmf-ed-bgrow','nmf-ed-bgswatch','nmf-ed-style-toggles'];
  const SKIP_TAGS = new Set(['SCRIPT','STYLE','BUTTON','INPUT','SELECT','TEXTAREA','PRE','CODE']);
  const INLINE_TAGS = new Set(['SPAN','BR','EM','STRONG','B','I','A','SUP','SUB','MARK','SMALL','U']);

  const SLIDE_BG_PRESETS = [
    { label: 'Beige',       value: '#F5F0E6' },
    { label: 'Crème',       value: '#FAF7F2' },
    { label: 'Violet pâle', value: '#EDE8F8' },
    { label: 'Sombre',      value: '#1A1A1A' },
    { label: 'Noir',        value: '#0E0E0E' },
  ];
  const SLIDE_GRADIENT_PRESETS = [
    { label: 'Beige → violet pâle',  value: 'linear-gradient(145deg,#F5F0E6 0%,#FAF7F2 45%,#EDE8F8 100%)' },
    { label: 'Crème → violet pâle',  value: 'linear-gradient(140deg,#FAF7F2 0%,#F5F0E6 40%,#EDE8F8 100%)' },
    { label: 'Violet → mauve',       value: 'linear-gradient(155deg,#FAF7F2 0%,#EDE8F8 50%,#D9CAF5 100%)' },
    { label: 'Violet diagonal',      value: 'linear-gradient(135deg,#EDE8F8 0%,#FAF7F2 60%,#F0E8F5 100%)' },
    { label: 'Sombre violet',        value: 'linear-gradient(160deg,#0F0F18 0%,#1A1A1A 55%,#1F1530 100%)' },
    { label: 'Sombre profond',       value: 'linear-gradient(140deg,#0E0E0E 0%,#1A1A1A 100%)' },
  ];
  const NMF_PALETTE = [
    { name: 'violet', value: VIOLET },
    { name: 'violet clair', value: VIOLET_LIGHT },
    { name: 'noir', value: '#1A1A1A' },
    { name: 'gris', value: '#6B6B6B' },
    { name: 'crème', value: '#F0EDE8' },
    { name: 'vert', value: '#2A8C7E' },
    { name: 'orange', value: '#D97706' },
    { name: 'rouge', value: '#C73E5C' },
    { name: 'blanc', value: '#FFFFFF' },
  ];

  // ── State ─────────────────────────────────────────────────────────────
  let edits = loadEdits();
  let editMode = false;
  let history = [];
  let historyIdx = -1;
  let currentEditable = null;        // primary (dernier focused)
  let multiSelected = new Set();     // tous les éléments multi-sélectionnés
  let suppressHistory = false;
  let exporting = false;
  const loadedFonts = new Set();

  function loadEdits() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); }
    catch { return {}; }
  }
  function saveEditsLocal() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(edits)); }
    catch { flashStatus('Erreur localStorage', 'err'); }
  }
  function flashStatus(msg, type) {
    const el = document.querySelector('.nmf-ed-status');
    if (!el) return;
    el.textContent = msg;
    el.dataset.type = type || 'ok';
    clearTimeout(flashStatus._t);
    flashStatus._t = setTimeout(() => { el.textContent = ''; el.dataset.type = ''; }, 2400);
  }

  // ── Smart text-container detection ────────────────────────────────────
  function shouldSkip(el) {
    if (SKIP_TAGS.has(el.tagName)) return true;
    if (!el.classList) return false;
    for (const c of SKIP_CLASSES) if (el.classList.contains(c)) return true;
    return false;
  }
  function isInlineOnly(el) {
    // Accepte les enfants inline OU SKIP (ex. logo-nmf, bk — décoratifs non-éditables)
    return Array.from(el.children).every(c => INLINE_TAGS.has(c.tagName) || shouldSkip(c));
  }
  function hasDirectText(el) {
    for (const n of el.childNodes) {
      if (n.nodeType === 3 && n.textContent.trim()) return true;
    }
    return false;
  }
  // Pré-traitement : wrappe les text-nodes orphelins (texte direct mélangé à des div block)
  // dans des <span data-nmf-orphan> pour qu'ils deviennent des cibles d'édition isolées.
  function preprocessSlide(slide) {
    function walk(el) {
      if (!el || el.nodeType !== 1) return;
      if (shouldSkip(el)) return;
      const orphans = [];
      let hasNonInlineSibling = false;
      for (const n of el.childNodes) {
        if (n.nodeType === 3 && n.textContent.trim()) {
          orphans.push(n);
        } else if (n.nodeType === 1 && !INLINE_TAGS.has(n.tagName)) {
          hasNonInlineSibling = true;
        }
      }
      if (hasNonInlineSibling && orphans.length) {
        orphans.forEach(node => {
          const span = document.createElement('span');
          span.setAttribute('data-nmf-orphan', '1');
          span.textContent = node.textContent;
          node.parentNode.replaceChild(span, node);
        });
      }
      Array.from(el.children).forEach(walk);
    }
    walk(slide);
  }
  function preprocessAllSlides() {
    document.querySelectorAll('.slide').forEach(preprocessSlide);
  }

  function findEditables(slide) {
    const out = [];
    function walk(el) {
      if (!el || el.nodeType !== 1) return;
      if (shouldSkip(el)) return;
      // Si l'élément a du texte direct + uniquement enfants inline (ou skippés) → container éditable
      if (hasDirectText(el) && isInlineOnly(el) && el.textContent.trim()) {
        out.push(el);
        return;
      }
      Array.from(el.children).forEach(walk);
    }
    walk(slide);
    return out;
  }
  function getAllEditables() {
    const out = [];
    document.querySelectorAll('.slide').forEach(s => out.push(...findEditables(s)));
    return out;
  }
  function ensureIds() {
    const slides = Array.from(document.querySelectorAll('.slide'));
    slides.forEach((slide, sIdx) => {
      const list = findEditables(slide);
      list.forEach((el, i) => {
        if (!el.dataset.nmfId) el.dataset.nmfId = `s${sIdx}_e${i}`;
      });
    });
  }

  // ── History ───────────────────────────────────────────────────────────
  function snapshot() {
    return getAllEditables().map(el => ({
      id: el.dataset.nmfId,
      html: el.innerHTML,
      style: el.getAttribute('style') || '',
    }));
  }
  // Undo intelligent : on stocke un snapshot complet, mais on calcule les IDs
  // d'éléments réellement modifiés entre 2 snapshots. À l'undo, on ne restaure
  // QUE ces éléments (pas tout le DOM). Évite que Ctrl+Z affecte les autres.
  function pushHistory() {
    if (suppressHistory) return;
    const current = snapshot();
    let changedIds = [];
    if (history.length > 0) {
      const prev = history[historyIdx];
      const prevMap = new Map(prev.snap.map(s => [s.id, s]));
      changedIds = current
        .filter(c => {
          const p = prevMap.get(c.id);
          return !p || p.html !== c.html || p.style !== c.style;
        })
        .map(c => c.id);
      // Pas de vraie modif → on n'écrase rien
      if (changedIds.length === 0) return;
    } else {
      changedIds = current.map(c => c.id);
    }
    history = history.slice(0, historyIdx + 1);
    history.push({ snap: current, changedIds });
    if (history.length > HISTORY_MAX) history.shift();
    historyIdx = history.length - 1;
    updateUndoRedoButtons();
  }

  function applyOnlyChanged(snapEntry, changedIds) {
    suppressHistory = true;
    const targetMap = new Map(snapEntry.snap.map(s => [s.id, s]));
    changedIds.forEach(id => {
      const el = document.querySelector(`[data-nmf-id="${id}"]`);
      const snap = targetMap.get(id);
      if (!el || !snap) return;
      el.innerHTML = snap.html;
      if (snap.style) el.setAttribute('style', snap.style); else el.removeAttribute('style');
    });
    suppressHistory = false;
    persistEditsFromDOM();
  }

  function undo() {
    if (historyIdx <= 0) { flashStatus && flashStatus('Rien à annuler', 'warn'); return; }
    // Les IDs modifiés entre snap (historyIdx-1) et snap (historyIdx)
    const changedIds = history[historyIdx].changedIds;
    historyIdx--;
    applyOnlyChanged(history[historyIdx], changedIds);
    updateUndoRedoButtons();
    flashStatus && flashStatus(`↶ ${changedIds.length} élément${changedIds.length > 1 ? 's' : ''}`);
  }
  function redo() {
    if (historyIdx >= history.length - 1) { flashStatus && flashStatus('Rien à refaire', 'warn'); return; }
    historyIdx++;
    const changedIds = history[historyIdx].changedIds;
    applyOnlyChanged(history[historyIdx], changedIds);
    updateUndoRedoButtons();
    flashStatus && flashStatus(`↷ ${changedIds.length} élément${changedIds.length > 1 ? 's' : ''}`);
  }
  function updateUndoRedoButtons() {
    const u = document.querySelector('[data-act="undo"]');
    const r = document.querySelector('[data-act="redo"]');
    if (u) u.disabled = historyIdx <= 0;
    if (r) r.disabled = historyIdx >= history.length - 1;
  }

  // ── Persistence sync from DOM ─────────────────────────────────────────
  function persistEditsFromDOM() {
    edits.texts = {};
    edits.styles = {};
    edits.slideBgs = edits.slideBgs || {};
    getAllEditables().forEach(el => {
      const id = el.dataset.nmfId;
      if (!id) return;
      edits.texts[id] = el.innerHTML;
      const style = el.getAttribute('style');
      if (style) edits.styles[id] = style;
    });
    saveEditsLocal();
  }
  function persistSlideBg(idx, value) {
    edits.slideBgs = edits.slideBgs || {};
    if (value) edits.slideBgs[idx] = value;
    else delete edits.slideBgs[idx];
    saveEditsLocal();
  }

  // ── Dynamic preview scaling ───────────────────────────────────────────
  let inlineUserZoom = 1;
  function recomputeScale() {
    if (exporting) return; // pendant l'export, on laisse export-png gérer
    const inspectorW = editMode ? 290 : 0;
    const marginX = 40;
    const topPad = 28;
    const bottomBar = editMode ? 110 : 90; // toolbar + caption
    const captionH = 140; // place pour la caption sous le viewer
    const availW = Math.max(360, window.innerWidth - inspectorW - marginX * 2);
    const availH = Math.max(420, window.innerHeight - topPad - bottomBar - captionH);
    const fitted = Math.min(availW / 1080, availH / 1350, 0.9);
    const scale = fitted * inlineUserZoom;
    document.documentElement.style.setProperty('--sc', String(scale.toFixed(3)));
  }
  function setupInlineWheelZoom() {
    document.addEventListener('wheel', e => {
      if (!(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      const delta = -e.deltaY * 0.0015;
      inlineUserZoom = Math.max(0.2, Math.min(4, inlineUserZoom + delta));
      recomputeScale();
      flashStatus && flashStatus(`Zoom ${Math.round(inlineUserZoom * 100)}%`);
    }, { passive: false });
  }

  // ── UI ────────────────────────────────────────────────────────────────
  function injectStyles() {
    const s = document.createElement('style');
    s.setAttribute('data-nmf-editor', 'true');
    s.textContent = `
body { background:#0E0E0E !important; }

/* Toolbar bas */
.nmf-ed-bar { position: fixed; left: 50%; bottom: 14px; transform: translateX(-50%); z-index: 9999;
  background: rgba(14,14,14,0.97); color: #F0EDE8; border: 1px solid rgba(255,255,255,0.08);
  border-radius: 14px; padding: 10px 14px; display: flex; align-items: center; gap: 10px;
  font-family: 'DM Sans', system-ui, sans-serif; font-size: 12px; box-shadow: 0 12px 38px rgba(0,0,0,0.6);
  max-width: calc(100vw - 24px); flex-wrap: wrap; backdrop-filter: blur(8px); }
.nmf-ed-btn { background: rgba(123,79,224,0.16); color: #F0EDE8; border: 1px solid rgba(123,79,224,0.35);
  padding: 7px 13px; border-radius: 7px; cursor: pointer; font-family: inherit; font-size: 12px;
  letter-spacing: 0.04em; transition: all .15s; line-height: 1; white-space: nowrap; }
.nmf-ed-btn:hover:not(:disabled) { background: rgba(123,79,224,0.32); border-color: rgba(123,79,224,0.6); }
.nmf-ed-btn:disabled { opacity: 0.35; cursor: not-allowed; }
.nmf-ed-btn.active { background: ${VIOLET}; border-color: ${VIOLET}; color: #fff; }
.nmf-ed-btn.warn { background: rgba(217,119,6,0.15); border-color: rgba(217,119,6,0.4); }
.nmf-ed-btn.success { background: rgba(42,140,126,0.18); border-color: rgba(42,140,126,0.5); }
.nmf-ed-controls { display: none; align-items: center; gap: 8px; flex-wrap: wrap; }
.nmf-ed-controls.on { display: flex; }
.nmf-ed-divider { width: 1px; height: 22px; background: rgba(255,255,255,0.1); }
.nmf-ed-status { font-size: 10px; letter-spacing: 1.5px; text-transform: uppercase; min-width: 90px;
  font-weight: 500; color: rgba(240,237,232,0.5); }
.nmf-ed-status[data-type="ok"]   { color: #6FD2A2; }
.nmf-ed-status[data-type="warn"] { color: #F1AC4D; }
.nmf-ed-status[data-type="err"]  { color: #FF7B95; }

/* Inspecteur panneau droit */
.nmf-ed-inspector { position: fixed; right: 14px; top: 50%; transform: translateY(-50%); z-index: 9998;
  background: rgba(14,14,14,0.97); color: #F0EDE8; border: 1px solid rgba(255,255,255,0.08);
  border-radius: 14px; padding: 16px; width: 270px; box-shadow: 0 12px 38px rgba(0,0,0,0.6);
  font-family: 'DM Sans', system-ui, sans-serif; font-size: 12px; display: none; max-height: 86vh;
  overflow-y: auto; backdrop-filter: blur(8px); }
.nmf-ed-inspector.on { display: block; }
.nmf-ed-inspector::-webkit-scrollbar { width: 4px; }
.nmf-ed-inspector::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.18); border-radius: 999px; }
.nmf-ed-section { padding: 10px 0; border-bottom: 1px solid rgba(255,255,255,0.06); }
.nmf-ed-section:last-child { border-bottom: 0; }
.nmf-ed-section-title { font-size: 9px; letter-spacing: 2.5px; text-transform: uppercase;
  color: rgba(240,237,232,0.45); margin-bottom: 8px; font-weight: 500; }
.nmf-ed-row { display: flex; align-items: center; gap: 8px; margin: 6px 0; }
.nmf-ed-row label { font-size: 11px; color: rgba(240,237,232,0.7); min-width: 60px; }
.nmf-ed-range { -webkit-appearance: none; appearance: none; flex: 1; height: 3px; background: rgba(255,255,255,0.16);
  border-radius: 999px; outline: none; cursor: pointer; }
.nmf-ed-range::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 14px; height: 14px;
  background: ${VIOLET}; border-radius: 50%; cursor: pointer; border: 2px solid #fff; }
.nmf-ed-range::-moz-range-thumb { width: 14px; height: 14px; background: ${VIOLET}; border-radius: 50%;
  cursor: pointer; border: 2px solid #fff; }
.nmf-ed-display { font-variant-numeric: tabular-nums; color: #F0EDE8; min-width: 44px; font-weight: 500;
  font-size: 11px; text-align: right; }
.nmf-ed-stepper { display: flex; gap: 2px; }
.nmf-ed-stepper button { background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.12);
  color: #F0EDE8; width: 22px; height: 22px; border-radius: 5px; cursor: pointer; font-family: inherit;
  font-size: 12px; padding: 0; line-height: 1; }
.nmf-ed-stepper button:hover { background: rgba(123,79,224,0.25); border-color: ${VIOLET}; }
.nmf-ed-palette { display: flex; flex-wrap: wrap; gap: 6px; }
.nmf-ed-swatch { width: 24px; height: 24px; border-radius: 6px; cursor: pointer; border: 2px solid rgba(255,255,255,0.15);
  transition: transform .12s, border-color .12s; padding: 0; }
.nmf-ed-swatch:hover { transform: scale(1.12); border-color: #fff; }
.nmf-ed-style-toggles { display: flex; gap: 4px; flex-wrap: wrap; }
.nmf-ed-style-toggles .nmf-ed-btn { min-width: 32px; padding: 6px 10px; font-weight: 700; }
.nmf-ed-target { font-size: 10px; color: ${VIOLET_LIGHT}; letter-spacing: 1.5px; text-transform: uppercase;
  margin-top: 4px; word-break: break-all; }
.nmf-ed-bgrow { display: flex; gap: 6px; flex-wrap: wrap; }
.nmf-ed-bgswatch { width: 30px; height: 30px; border-radius: 6px; cursor: pointer; border: 2px solid rgba(255,255,255,0.2); padding: 0; background-size: cover; background-position: center; }
.nmf-ed-bgswatch:hover { border-color: ${VIOLET}; }
.nmf-ed-bgswatch.active { border-color: ${VIOLET}; box-shadow: 0 0 0 2px rgba(123,79,224,0.5); }
/* Gradient builder */
.nmf-ed-grad-custom { margin-top: 8px; border: 1px solid rgba(255,255,255,0.08); border-radius: 6px; padding: 6px 8px; background: rgba(255,255,255,0.02); }
.nmf-ed-grad-custom > summary { cursor: pointer; font-size: 10px; letter-spacing: 1.5px; text-transform: uppercase; color: ${VIOLET_LIGHT}; padding: 4px 0; list-style: none; user-select: none; }
.nmf-ed-grad-custom > summary::before { content: '▸ '; opacity: 0.6; }
.nmf-ed-grad-custom[open] > summary::before { content: '▾ '; }
.nmf-ed-grad-fields { display: flex; flex-direction: column; gap: 8px; padding: 10px 2px 4px; }
.nmf-ed-grad-fields label { display: flex; align-items: center; gap: 8px; font-size: 11px; color: rgba(240,237,232,0.8); }
.nmf-ed-grad-fields label > span:first-child { min-width: 60px; }
.nmf-ed-grad-fields input[type="range"] { flex: 1; }
.nmf-ed-grad-fields input[type="color"] { width: 30px; height: 24px; border: 1px solid rgba(255,255,255,0.15); border-radius: 4px; background: transparent; cursor: pointer; padding: 0; }
.nmf-ed-grad-fields input[type="checkbox"] { accent-color: ${VIOLET}; }
.nmf-ed-grad-preview { height: 28px; border-radius: 5px; border: 1px solid rgba(255,255,255,0.12); margin: 2px 0 4px; }
.nmf-ed-grad-fields .nmf-ed-btn { align-self: flex-start; padding: 6px 12px; font-size: 11px; }
.nmf-ed-align { display: flex; gap: 4px; }
.nmf-ed-align button { flex: 1; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.1);
  color: #F0EDE8; padding: 6px; border-radius: 5px; cursor: pointer; font-family: inherit; font-size: 14px; }
.nmf-ed-align button.active { background: ${VIOLET}; border-color: ${VIOLET}; }
.nmf-ed-align button:hover:not(.active) { background: rgba(123,79,224,0.18); }

/* Edition active */
body.nmf-edit-on .slide [contenteditable="true"] {
  outline: 1px dashed rgba(123,79,224,0.45); outline-offset: 4px; cursor: text;
  transition: outline-color .12s, background-color .12s;
}
body.nmf-edit-on .slide [contenteditable="true"]:hover { outline-color: ${VIOLET}; background: rgba(123,79,224,0.04); }
body.nmf-edit-on .slide [contenteditable="true"]:focus { outline-style: solid; outline-width: 2px; outline-color: ${VIOLET}; background: rgba(123,79,224,0.07); }
.slide [contenteditable="true"].nmf-multi { outline: 2.5px solid ${VIOLET} !important; outline-offset: 5px !important; background: rgba(123,79,224,0.11) !important; box-shadow: 0 0 0 6px rgba(123,79,224,0.08); }

/* Poignées de redimensionnement (overflow visible forcé sur slide pour qu'elles débordent) */
.slide { overflow: visible !important; }
.nmf-handle {
  position: absolute !important;
  width: 16px !important; height: 16px !important;
  background: #fff !important;
  border: 3px solid ${VIOLET} !important;
  border-radius: 3px !important;
  z-index: 99999 !important;
  box-shadow: 0 2px 8px rgba(0,0,0,0.35) !important;
  transition: background .12s, transform .12s !important;
  display: block !important;
  opacity: 1 !important;
  pointer-events: auto !important;
}
.nmf-handle:hover { background: ${VIOLET} !important; transform: scale(1.3) !important; }
.nmf-handle-n  { top: -10px !important;    left: 50%   !important; margin-left: -8px !important; cursor: n-resize; }
.nmf-handle-s  { bottom: -10px !important; left: 50%   !important; margin-left: -8px !important; cursor: s-resize; }
.nmf-handle-e  { top: 50%     !important; right: -10px !important; margin-top: -8px !important;  cursor: e-resize; }
.nmf-handle-w  { top: 50%     !important; left: -10px  !important; margin-top: -8px !important;  cursor: w-resize; }
.nmf-handle-ne { top: -10px !important;    right: -10px !important; cursor: ne-resize; }
.nmf-handle-nw { top: -10px !important;    left: -10px  !important; cursor: nw-resize; }
.nmf-handle-se { bottom: -10px !important; right: -10px !important; cursor: se-resize; }
.nmf-handle-sw { bottom: -10px !important; left: -10px  !important; cursor: sw-resize; }
.nmf-size-label {
  position: absolute; top: -28px; left: 50%; transform: translateX(-50%);
  background: ${VIOLET}; color: #fff; padding: 3px 8px; border-radius: 4px;
  font-family: 'DM Sans', sans-serif; font-size: 11px; font-weight: 500;
  letter-spacing: 0.5px; white-space: nowrap; pointer-events: none;
  z-index: 9999;
}

/* === Export mode (inline) — kill TOUT ce qui ressemble à un cadre éditeur === */
body.nmf-exporting .nmf-ed-bar,
body.nmf-exporting .nmf-ed-inspector,
body.nmf-exporting .nmf-handle,
body.nmf-exporting .nmf-move-badge,
body.nmf-exporting .nmf-size-label,
body.nmf-exporting .nmf-multi-overlay { display: none !important; }
body.nmf-exporting [contenteditable],
body.nmf-exporting [contenteditable]:hover,
body.nmf-exporting [contenteditable]:focus,
body.nmf-exporting [contenteditable]:focus-visible,
body.nmf-exporting [contenteditable].nmf-multi,
body.nmf-exporting .slide [contenteditable="true"],
body.nmf-exporting .slide [contenteditable="true"]:hover,
body.nmf-exporting .slide [contenteditable="true"]:focus,
body.nmf-exporting .slide [contenteditable="true"]:focus-visible,
body.nmf-exporting .slide [contenteditable="true"].nmf-multi,
body.nmf-exporting [data-nmf-image] {
  outline: none !important;
  outline-color: transparent !important;
  outline-width: 0 !important;
  background-color: transparent !important;
  box-shadow: none !important;
}
body.nmf-exporting [style*="background-image"] { background-color: transparent !important; }

/* Centrage du viewer en grand */
body { display: flex; flex-direction: column; align-items: center; justify-content: flex-start;
       padding-top: 24px !important; padding-bottom: 130px !important; min-height: 100vh; }
`;
    document.head.appendChild(s);
  }

  function injectBar() {
    const bar = document.createElement('div');
    bar.className = 'nmf-ed-bar';
    bar.setAttribute('data-nmf-editor', 'true');
    bar.innerHTML = `
      <button class="nmf-ed-btn" data-act="toggle">Mode édition</button>
      <div class="nmf-ed-controls">
        <div class="nmf-ed-divider"></div>
        <button class="nmf-ed-btn" data-act="undo" title="Ctrl+Z">↶</button>
        <button class="nmf-ed-btn" data-act="redo" title="Ctrl+Y">↷</button>
        <div class="nmf-ed-divider"></div>
        <button class="nmf-ed-btn success" data-act="save" title="Ctrl+S — sauvegarde sur le fichier HTML">💾 Sauver disque</button>
        <div class="nmf-ed-divider"></div>
        <button class="nmf-ed-btn warn" data-act="reset" title="Efface les modifs en cours">↺ reset</button>
        <div class="nmf-ed-divider"></div>
        <span class="nmf-ed-status"></span>
      </div>
    `;
    document.body.appendChild(bar);
    bar.querySelector('[data-act="toggle"]').addEventListener('click', toggleEditMode);
    bar.querySelector('[data-act="undo"]').addEventListener('click', undo);
    bar.querySelector('[data-act="redo"]').addEventListener('click', redo);
    bar.querySelector('[data-act="save"]').addEventListener('click', saveToDisk);
    bar.querySelector('[data-act="reset"]').addEventListener('click', resetAll);
  }

  function injectInspector() {
    const panel = document.createElement('aside');
    panel.className = 'nmf-ed-inspector';
    panel.setAttribute('data-nmf-editor', 'true');
    panel.innerHTML = `
      <div class="nmf-ed-section">
        <div class="nmf-ed-section-title">Inspecteur</div>
        <div class="nmf-ed-target" id="nmf-target">— clique un texte pour l'éditer</div>
      </div>

      <div class="nmf-ed-section" data-when="focus">
        <div class="nmf-ed-section-title">Taille</div>
        <div class="nmf-ed-row">
          <input type="range" class="nmf-ed-range" data-act="size" min="10" max="260" step="1" value="90">
          <span class="nmf-ed-display" data-display="size">90</span>
          <div class="nmf-ed-stepper">
            <button data-act="size-minus">−</button>
            <button data-act="size-plus">+</button>
          </div>
        </div>
      </div>

      <div class="nmf-ed-section" data-when="focus">
        <div class="nmf-ed-section-title">Hauteur de ligne</div>
        <div class="nmf-ed-row">
          <input type="range" class="nmf-ed-range" data-act="lh" min="0.8" max="2.4" step="0.05" value="1.1">
          <span class="nmf-ed-display" data-display="lh">1.10</span>
        </div>
      </div>

      <div class="nmf-ed-section" data-when="focus">
        <div class="nmf-ed-section-title">Espacement</div>
        <div class="nmf-ed-row">
          <input type="range" class="nmf-ed-range" data-act="tracking" min="-6" max="20" step="0.5" value="0">
          <span class="nmf-ed-display" data-display="tracking">0</span>
        </div>
      </div>

      <div class="nmf-ed-section" data-when="focus">
        <div class="nmf-ed-section-title">Alignement</div>
        <div class="nmf-ed-align">
          <button data-act="align-left" title="Gauche">⇤</button>
          <button data-act="align-center" title="Centré">⇔</button>
          <button data-act="align-right" title="Droite">⇥</button>
          <button data-act="align-justify" title="Justifié">≡</button>
        </div>
      </div>

      <div class="nmf-ed-section" data-when="focus">
        <div class="nmf-ed-section-title">Style sur sélection</div>
        <div class="nmf-ed-style-toggles">
          <button class="nmf-ed-btn" data-act="bold" title="Ctrl+B"><b>B</b></button>
          <button class="nmf-ed-btn" data-act="italic" title="Ctrl+I"><i>I</i></button>
          <button class="nmf-ed-btn" data-act="violet" title="Ctrl+Shift+V"><i style="color:${VIOLET_LIGHT}">Iv</i></button>
          <button class="nmf-ed-btn" data-act="underline" title="Souligné"><u>U</u></button>
          <button class="nmf-ed-btn" data-act="strip" title="Retire styles inline">✕</button>
        </div>
      </div>

      <div class="nmf-ed-section" data-when="focus">
        <div class="nmf-ed-section-title">Couleur (sélection ou élément)</div>
        <div class="nmf-ed-palette" id="nmf-palette"></div>
      </div>

      <div class="nmf-ed-section">
        <div class="nmf-ed-section-title">Fond de la slide — aplats</div>
        <div class="nmf-ed-bgrow" id="nmf-bgrow"></div>
        <div class="nmf-ed-section-title" style="margin-top:12px;">Fond de la slide — dégradés</div>
        <div class="nmf-ed-bgrow" id="nmf-gradrow"></div>
        <details class="nmf-ed-grad-custom">
          <summary>Dégradé custom</summary>
          <div class="nmf-ed-grad-fields">
            <div class="nmf-ed-grad-preview" id="nmf-grad-preview"></div>
            <label><span>Angle</span><input type="range" min="0" max="360" value="145" data-act="grad-angle"><span data-display="grad-angle" style="min-width:36px;text-align:right;">145°</span></label>
            <label><span>Début</span><input type="color" value="#F5F0E6" data-act="grad-c1"></label>
            <label><span>Milieu</span><input type="color" value="#FAF7F2" data-act="grad-c2"><input type="checkbox" data-act="grad-c2-on" checked><span style="font-size:10px;opacity:0.7;">3 stops</span></label>
            <label><span>Fin</span><input type="color" value="#EDE8F8" data-act="grad-c3"></label>
            <button class="nmf-ed-btn" data-act="grad-apply">Appliquer ce dégradé</button>
          </div>
        </details>
      </div>
    `;
    document.body.appendChild(panel);

    panel.querySelector('[data-act="size"]').addEventListener('input', e => setFontSize(parseInt(e.target.value, 10)));
    panel.querySelector('[data-act="size-minus"]').addEventListener('click', () => bumpFontSize(-2));
    panel.querySelector('[data-act="size-plus"]').addEventListener('click', () => bumpFontSize(+2));
    panel.querySelector('[data-act="lh"]').addEventListener('input', e => setLineHeight(parseFloat(e.target.value)));
    panel.querySelector('[data-act="tracking"]').addEventListener('input', e => setTracking(parseFloat(e.target.value)));

    panel.querySelectorAll('[data-act^="align-"]').forEach(btn => {
      btn.addEventListener('click', () => setAlign(btn.dataset.act.replace('align-', '')));
    });

    const styleBtns = ['bold','italic','violet','underline','strip'];
    styleBtns.forEach(act => {
      const b = panel.querySelector(`[data-act="${act}"]`);
      if (!b) return;
      b.addEventListener('mousedown', e => e.preventDefault());
      b.addEventListener('click', () => {
        if (act === 'bold') return toggleBold();
        if (act === 'italic') return toggleItalic();
        if (act === 'violet') return wrapItalicViolet();
        if (act === 'underline') return toggleUnderline();
        if (act === 'strip') return stripInlineStyles();
      });
    });

    const palette = panel.querySelector('#nmf-palette');
    NMF_PALETTE.forEach(c => {
      const sw = document.createElement('button');
      sw.className = 'nmf-ed-swatch';
      sw.style.background = c.value;
      sw.title = `${c.name} (${c.value})`;
      sw.addEventListener('mousedown', e => e.preventDefault());
      sw.addEventListener('click', () => applyColor(c.value));
      palette.appendChild(sw);
    });

    const bgrow = panel.querySelector('#nmf-bgrow');
    SLIDE_BG_PRESETS.forEach(p => {
      const sw = document.createElement('button');
      sw.className = 'nmf-ed-bgswatch';
      sw.style.background = p.value;
      sw.title = p.label;
      sw.dataset.bg = p.value;
      sw.addEventListener('click', () => setSlideBackground(p.value));
      bgrow.appendChild(sw);
    });

    const gradrow = panel.querySelector('#nmf-gradrow');
    SLIDE_GRADIENT_PRESETS.forEach(p => {
      const sw = document.createElement('button');
      sw.className = 'nmf-ed-bgswatch';
      sw.style.background = p.value;
      sw.title = p.label;
      sw.dataset.bg = p.value;
      sw.addEventListener('click', () => setSlideBackground(p.value));
      gradrow.appendChild(sw);
    });

    // Gradient custom builder
    const gradPreview = panel.querySelector('#nmf-grad-preview');
    const gradInputs = {
      angle: panel.querySelector('[data-act="grad-angle"]'),
      c1: panel.querySelector('[data-act="grad-c1"]'),
      c2: panel.querySelector('[data-act="grad-c2"]'),
      c2on: panel.querySelector('[data-act="grad-c2-on"]'),
      c3: panel.querySelector('[data-act="grad-c3"]'),
      angleDisp: panel.querySelector('[data-display="grad-angle"]'),
    };
    function buildCustomGradient() {
      const a = gradInputs.angle.value;
      const c1 = gradInputs.c1.value;
      const c2 = gradInputs.c2.value;
      const c3 = gradInputs.c3.value;
      const useMid = gradInputs.c2on.checked;
      const stops = useMid
        ? `${c1} 0%, ${c2} 50%, ${c3} 100%`
        : `${c1} 0%, ${c3} 100%`;
      return `linear-gradient(${a}deg, ${stops})`;
    }
    function refreshGradPreview() {
      const g = buildCustomGradient();
      gradPreview.style.background = g;
      gradInputs.angleDisp.textContent = `${gradInputs.angle.value}°`;
    }
    ['input', 'change'].forEach(evt => {
      gradInputs.angle.addEventListener(evt, refreshGradPreview);
      gradInputs.c1.addEventListener(evt, refreshGradPreview);
      gradInputs.c2.addEventListener(evt, refreshGradPreview);
      gradInputs.c2on.addEventListener(evt, refreshGradPreview);
      gradInputs.c3.addEventListener(evt, refreshGradPreview);
    });
    panel.querySelector('[data-act="grad-apply"]').addEventListener('click', () => {
      setSlideBackground(buildCustomGradient());
    });
    refreshGradPreview();

    panel.querySelectorAll('[data-when="focus"]').forEach(s => s.style.opacity = '0.4');
  }

  // ── Edit mode toggle ──────────────────────────────────────────────────
  function toggleEditMode() {
    editMode = !editMode;
    document.body.classList.toggle('nmf-edit-on', editMode);
    document.querySelector('[data-act="toggle"]').classList.toggle('active', editMode);
    document.querySelector('.nmf-ed-controls').classList.toggle('on', editMode);
    document.querySelector('.nmf-ed-inspector').classList.toggle('on', editMode);

    ensureIds();
    getAllEditables().forEach(el => {
      if (editMode) {
        el.setAttribute('contenteditable', 'true');
        el.addEventListener('blur', onElBlur);
        el.addEventListener('focus', onElFocus);
        el.addEventListener('input', onElInput);
        attachMultiSelectHandler(el);
      } else {
        el.removeAttribute('contenteditable');
        el.removeEventListener('blur', onElBlur);
        el.removeEventListener('focus', onElFocus);
        el.removeEventListener('input', onElInput);
        el.classList.remove('nmf-multi');
      }
    });
    if (!editMode) { clearMultiSelect(); detachHandles(); }

    // Désactive l'avancement par clic du sc-wrap pendant édition
    const wrap = document.querySelector('.sc-wrap');
    if (wrap) {
      if (editMode) {
        if (wrap.onclick) wrap._nmfSavedOnClick = wrap.onclick;
        wrap.onclick = null;
        wrap.style.cursor = 'default';
      } else {
        if (wrap._nmfSavedOnClick) { wrap.onclick = wrap._nmfSavedOnClick; }
        wrap.style.cursor = '';
      }
    }

    if (editMode && history.length === 0) pushHistory();
    recomputeScale();
    if (editMode) {
      updateInspectorForFocus(null);
      updateBgSwatchesForActiveSlide();
    }
  }

  // ── Focus tracking ────────────────────────────────────────────────────
  function onElFocus(e) {
    currentEditable = e.currentTarget;
    updateInspectorForFocus(currentEditable);
    // Affiche les poignées de resize si single-focus (pas en multi)
    if (multiSelected.size <= 1) attachHandlesTo(currentEditable);
  }
  function onElBlur() { /* on garde currentEditable pour permettre aux contrôles d'agir */ }
  function onElInput() {
    clearTimeout(onElInput._t);
    onElInput._t = setTimeout(() => { pushHistory(); persistEditsFromDOM(); }, 380);
  }

  function describeEl(el) {
    const tag = el.tagName.toLowerCase();
    const cls = Array.from(el.classList).filter(c => !c.startsWith('nmf-')).join('.');
    const txt = (el.textContent || '').trim().slice(0, 28);
    return cls ? `${tag}.${cls} · "${txt}…"` : `${tag} · "${txt}…"`;
  }

  function updateInspectorForFocus(el) {
    const target = document.querySelector('#nmf-target');
    const sections = document.querySelectorAll('.nmf-ed-inspector [data-when="focus"]');
    if (!el) {
      if (target) target.textContent = '— clique un texte pour l\'éditer';
      sections.forEach(s => s.style.opacity = '0.4');
      return;
    }
    sections.forEach(s => s.style.opacity = '1');
    if (target) target.textContent = '→ ' + describeEl(el);

    const cs = getComputedStyle(el);
    const sizePx = Math.round(parseFloat(cs.fontSize));
    setRange('size', sizePx);
    setDisplay('size', sizePx);

    const lhNum = cs.lineHeight === 'normal' ? 1.2 : parseFloat(cs.lineHeight) / parseFloat(cs.fontSize);
    setRange('lh', lhNum.toFixed(2));
    setDisplay('lh', lhNum.toFixed(2));

    let ls = cs.letterSpacing;
    let lsNum = ls === 'normal' ? 0 : parseFloat(ls) || 0;
    setRange('tracking', lsNum);
    setDisplay('tracking', lsNum);

    // Alignement actif
    const align = cs.textAlign;
    document.querySelectorAll('.nmf-ed-align button').forEach(b => {
      b.classList.toggle('active', b.dataset.act === `align-${align}` || (align === 'start' && b.dataset.act === 'align-left'));
    });
  }
  function setRange(act, v) { const r = document.querySelector(`[data-act="${act}"]`); if (r) r.value = v; }
  function setDisplay(act, v) { const d = document.querySelector(`[data-display="${act}"]`); if (d) d.textContent = v; }

  function updateBgSwatchesForActiveSlide() {
    const slide = document.querySelector('.slide.on'); if (!slide) return;
    // Priorité au dataset (valeur stable qu'on a appliquée), sinon fallback couleur calculée
    const applied = slide.dataset.nmfBg || slide.style.background || '';
    const norm = s => (s || '').replace(/\s+/g, '').toLowerCase();
    const appliedNorm = norm(applied);
    const fallbackHex = rgbToHex(getComputedStyle(slide).backgroundColor || '').toLowerCase();
    document.querySelectorAll('.nmf-ed-bgswatch').forEach(sw => {
      const bg = norm(sw.dataset.bg);
      sw.classList.toggle('active',
        bg === appliedNorm || bg === fallbackHex,
      );
    });
  }
  function rgbToHex(rgb) {
    const m = rgb.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    if (!m) return rgb;
    return '#' + [m[1], m[2], m[3]].map(n => parseInt(n, 10).toString(16).padStart(2, '0')).join('');
  }

  // ── Targets (focus + multi-selection) ─────────────────────────────────
  function getTargets() {
    if (multiSelected.size > 0) return Array.from(multiSelected);
    if (currentEditable) return [currentEditable];
    return [];
  }
  function ensureTargets() {
    const t = getTargets();
    if (t.length === 0) { flashStatus('Clique un texte d\'abord', 'warn'); return null; }
    return t;
  }

  // ── Re-sync parent après style change (dashboard mode) ───────────────
  function throttledReportFocus() {
    if (!DASHBOARD_MODE) return;
    clearTimeout(throttledReportFocus._t);
    throttledReportFocus._t = setTimeout(() => {
      if (currentEditable && multiSelected.size <= 1) {
        postToParent({ type: 'focus', el: describeFocus(currentEditable) });
      }
    }, 60);
  }

  // ── Actions sur élément focus (multi-aware) ───────────────────────────
  function setFontSize(px) {
    const ts = ensureTargets(); if (!ts) return;
    ts.forEach(el => { el.style.fontSize = px + 'px'; });
    setDisplay('size', px);
    setRange('size', px);
    debouncedPersist();
    throttledReportFocus();
  }
  function bumpFontSize(delta) {
    const ts = ensureTargets(); if (!ts) return;
    ts.forEach(el => {
      const cur = parseInt(getComputedStyle(el).fontSize, 10) || 90;
      el.style.fontSize = Math.max(8, Math.min(260, cur + delta)) + 'px';
    });
    const primary = currentEditable || ts[0];
    const v = parseInt(getComputedStyle(primary).fontSize, 10);
    setDisplay('size', v); setRange('size', v);
    debouncedPersist();
  }
  function setLineHeight(v) {
    const ts = ensureTargets(); if (!ts) return;
    ts.forEach(el => { el.style.lineHeight = String(v); });
    setDisplay('lh', Number(v).toFixed(2));
    debouncedPersist();
    throttledReportFocus();
  }
  function setTracking(v) {
    const ts = ensureTargets(); if (!ts) return;
    ts.forEach(el => { el.style.letterSpacing = v ? `${v}px` : ''; });
    setDisplay('tracking', v);
    debouncedPersist();
    throttledReportFocus();
  }
  function setAlign(dir) {
    const ts = ensureTargets(); if (!ts) return;
    ts.forEach(el => { el.style.textAlign = dir; });
    document.querySelectorAll('.nmf-ed-align button').forEach(b => b.classList.toggle('active', b.dataset.act === `align-${dir}`));
    debouncedPersist();
    throttledReportFocus();
  }
  function setFontFamily(family) {
    const ts = ensureTargets(); if (!ts) return;
    loadGoogleFont(family);
    const stack = `'${family}', 'Cormorant Garamond', 'DM Sans', system-ui, sans-serif`;
    ts.forEach(el => {
      el.style.fontFamily = stack;
      stripInlinePropFromDescendants(el, 'font-family');
    });
    flashStatus && flashStatus(`✓ ${family}`);
    debouncedPersist();
    throttledReportFocus();
  }
  // Strip une propriété inline des descendants pour que la cascade parent reprenne effet.
  // Critical : sinon les <span style="font-weight: normal"> créés par Ctrl+B précédents
  // overrident systématiquement le font-weight du parent.
  function stripInlinePropFromDescendants(el, cssProp) {
    el.querySelectorAll(`[style*="${cssProp}"]`).forEach(child => {
      child.style.removeProperty(cssProp);
    });
  }

  function setFontWeight(weight) {
    // Si sélection texte : wrap dans un span (style sur sélection)
    const sel = window.getSelection();
    if (sel && sel.rangeCount && !sel.isCollapsed && isSelectionInsideEditable(sel)) {
      wrapSelection({ fontWeight: String(weight) });
      pushHistory(); persistEditsFromDOM(); throttledReportFocus();
      return;
    }
    // Sinon : applique au focus + strip override des descendants
    const ts = ensureTargets(); if (!ts) return;
    ts.forEach(el => {
      el.style.fontWeight = String(weight);
      stripInlinePropFromDescendants(el, 'font-weight');
    });
    debouncedPersist();
    throttledReportFocus();
  }

  function applyGradient(gradient) {
    // Si une sélection texte est active → wrap dans un span avec gradient (par mot/lettre)
    const sel = window.getSelection();
    if (sel && sel.rangeCount && !sel.isCollapsed && isSelectionInsideEditable(sel)) {
      wrapSelection({
        backgroundImage: gradient,
        webkitBackgroundClip: 'text',
        backgroundClip: 'text',
        webkitTextFillColor: 'transparent',
        color: 'transparent',
      });
      pushHistory(); persistEditsFromDOM(); throttledReportFocus();
      flashStatus && flashStatus('✓ dégradé sur sélection');
      return;
    }
    // Sinon : applique sur l'élément focus + descendants avec texte
    const ts = ensureTargets(); if (!ts) return;
    ts.forEach(el => {
      applyGradientToEl(el, gradient);
      el.querySelectorAll('*').forEach(child => {
        const hasText = Array.from(child.childNodes).some(n => n.nodeType === 3 && n.textContent.trim());
        if (hasText) applyGradientToEl(child, gradient);
      });
    });
    debouncedPersist();
    throttledReportFocus();
    flashStatus && flashStatus('✓ dégradé appliqué');
  }
  function applyGradientToEl(el, gradient) {
    el.style.backgroundImage = gradient;
    el.style.webkitBackgroundClip = 'text';
    el.style.backgroundClip = 'text';
    el.style.webkitTextFillColor = 'transparent';
    el.style.color = 'transparent';
  }
  function clearGradient() {
    const ts = ensureTargets(); if (!ts) return;
    ts.forEach(el => {
      clearGradientOnEl(el);
      el.querySelectorAll('*').forEach(clearGradientOnEl);
    });
    debouncedPersist();
    throttledReportFocus();
    flashStatus && flashStatus('✓ dégradé retiré');
  }
  function clearGradientOnEl(el) {
    el.style.removeProperty('background-image');
    el.style.removeProperty('-webkit-background-clip');
    el.style.removeProperty('background-clip');
    el.style.removeProperty('-webkit-text-fill-color');
    el.style.removeProperty('color');
  }

  function setTextShadow(opts) {
    const ts = ensureTargets(); if (!ts) return;
    let shadow = '';
    if (opts && (opts.x !== 0 || opts.y !== 0 || opts.blur > 0)) {
      const color = opts.color || 'rgba(0,0,0,0.35)';
      shadow = `${opts.x || 0}px ${opts.y || 0}px ${opts.blur || 0}px ${color}`;
    }
    ts.forEach(el => { el.style.textShadow = shadow; });
    debouncedPersist();
    throttledReportFocus();
  }

  function duplicateElement() {
    if (!currentEditable) { flashStatus && flashStatus('Rien à dupliquer', 'warn'); return; }
    const src = currentEditable;
    const clone = src.cloneNode(true);
    // Strip artefacts éditeur du clone
    clone.querySelectorAll('[data-nmf-editor]').forEach(n => n.remove());
    clone.removeAttribute('data-nmf-id');
    clone.classList.remove('nmf-multi');
    clone.removeAttribute('contenteditable');
    // Décale légèrement
    const curLeft = parseFloat(src.style.left) || 0;
    const curTop  = parseFloat(src.style.top)  || 0;
    clone.style.position = 'relative';
    clone.style.left = (curLeft + 20) + 'px';
    clone.style.top  = (curTop + 20) + 'px';
    src.parentNode.insertBefore(clone, src.nextSibling);
    // Active edition mode sur le clone (mode inline) ou rend éditable (dashboard)
    if (DASHBOARD_MODE || editMode) {
      clone.setAttribute('contenteditable', 'true');
      attachMultiSelectHandler(clone);
    }
    ensureIds();
    flashStatus && flashStatus('✓ dupliqué');
    pushHistory(); persistEditsFromDOM();
  }

  function deleteElement() {
    const ts = getTargets();
    if (ts.length === 0) { flashStatus && flashStatus('Rien à supprimer', 'warn'); return; }
    if (!confirm(`Supprimer ${ts.length} élément${ts.length > 1 ? 's' : ''} ?`)) return;
    detachHandles();
    detachMultiHandles();
    ts.forEach(el => el.remove());
    currentEditable = null;
    multiSelected.clear();
    if (DASHBOARD_MODE) postToParent({ type: 'no-focus' });
    pushHistory(); persistEditsFromDOM();
    flashStatus && flashStatus('✓ supprimé');
  }

  function changeZIndex(delta) {
    const ts = ensureTargets(); if (!ts) return;
    ts.forEach(el => {
      const cur = parseInt(el.style.zIndex || getComputedStyle(el).zIndex, 10) || 0;
      el.style.position = el.style.position || 'relative';
      el.style.zIndex = String(cur + delta);
    });
    pushHistory(); persistEditsFromDOM();
    flashStatus && flashStatus(delta > 0 ? '↑ vers l\'avant' : '↓ vers l\'arrière');
  }
  function setZIndexAbsolute(level) {
    const ts = ensureTargets(); if (!ts) return;
    ts.forEach(el => {
      el.style.position = el.style.position || 'relative';
      el.style.zIndex = String(level);
    });
    pushHistory(); persistEditsFromDOM();
  }

  function insertImage(url) {
    const slide = document.querySelector('.slide.on');
    if (!slide) { flashStatus && flashStatus('Aucune slide active', 'warn'); return; }
    const wrap = document.createElement('div');
    wrap.setAttribute('data-nmf-image', 'true');
    wrap.style.cssText = 'position:absolute; left:240px; top:340px; width:600px; z-index:50; cursor:default;';
    const img = document.createElement('img');
    img.src = url;
    img.style.cssText = 'display:block; width:100%; height:auto; pointer-events:none; user-select:none; border-radius:2px;';
    wrap.appendChild(img);
    slide.appendChild(wrap);
    attachImageElementHandlers(wrap);
    ensureIds();
    currentEditable = wrap;
    attachHandlesTo(wrap);
    if (DASHBOARD_MODE) postToParent({ type: 'focus', el: describeFocus(wrap) });
    pushHistory(); persistEditsFromDOM();
    flashStatus && flashStatus('✓ image insérée');
  }
  function attachImageElementHandlers(wrap) {
    wrap.addEventListener('mousedown', e => {
      if (e.target.closest && e.target.closest('[data-nmf-editor]')) return; // handles
      if (e.shiftKey || e.ctrlKey || e.metaKey) {
        e.preventDefault(); e.stopPropagation();
        toggleMultiSelect(wrap);
      } else {
        clearMultiSelect();
        currentEditable = wrap;
        attachHandlesTo(wrap);
        if (DASHBOARD_MODE) postToParent({ type: 'focus', el: describeFocus(wrap) });
      }
    });
  }
  function isImageWrap(el) {
    return el && el.dataset && el.dataset.nmfImage === 'true';
  }

  function applyStyles(styles) {
    const ts = ensureTargets(); if (!ts) return;
    // Charge la police si demandée
    if (styles && styles.fontFamily) {
      const m = styles.fontFamily.match(/['"]([^'"]+)['"]/);
      if (m) loadGoogleFont(m[1]);
    }
    // Convertit les keys camelCase en kebab-case pour le strip descendants
    const kebabProps = Object.keys(styles || {}).map(k => k.replace(/[A-Z]/g, m => '-' + m.toLowerCase()));
    ts.forEach(el => {
      Object.entries(styles || {}).forEach(([k, v]) => {
        if (v === '' || v === null || v === undefined) {
          el.style.removeProperty(k.replace(/[A-Z]/g, m => '-' + m.toLowerCase()));
        } else {
          el.style[k] = v;
        }
      });
      // Strip les mêmes propriétés sur les descendants pour que la cascade prenne
      kebabProps.forEach(p => stripInlinePropFromDescendants(el, p));
    });
    debouncedPersist();
    throttledReportFocus();
    flashStatus && flashStatus('✓ preset appliqué');
  }
  // Polices commerciales hébergées localement — woff2 dans /fonts/<slug>/
  // Pour qu'elles fonctionnent : dépose canela-regular.woff2, canela-italic.woff2,
  // canela-bold.woff2 dans /public/fonts/canela/ (idem pour didot, pp-editorial-new).
  const LOCAL_FONT_FILES = {
    'Canela': 'canela',
    'Didot': 'didot',
    'PP Editorial New': 'pp-editorial-new',
    'Thrums Serif': 'thrums-serif',
  };
  function slugForFont(family) { return LOCAL_FONT_FILES[family] || null; }

  function injectLocalFontFace(family) {
    const slug = slugForFont(family);
    if (!slug) return;
    if (document.head.querySelector(`style[data-nmf-localfont="${slug}"]`)) return;
    const style = document.createElement('style');
    style.setAttribute('data-nmf-localfont', slug);
    style.setAttribute('data-nmf-editor', 'true');
    style.textContent = `
@font-face { font-family: '${family}'; font-weight: 400; font-style: normal;
  src: url('/fonts/${slug}/${slug}-regular.woff2') format('woff2'),
       url('/fonts/${slug}/${slug}-regular.woff') format('woff'),
       url('/fonts/${slug}/${slug}-regular.otf') format('opentype'),
       url('/fonts/${slug}/${slug}-regular.ttf') format('truetype');
  font-display: swap; }
@font-face { font-family: '${family}'; font-weight: 400; font-style: italic;
  src: url('/fonts/${slug}/${slug}-italic.woff2') format('woff2'),
       url('/fonts/${slug}/${slug}-italic.woff') format('woff'),
       url('/fonts/${slug}/${slug}-italic.otf') format('opentype'),
       url('/fonts/${slug}/${slug}-italic.ttf') format('truetype');
  font-display: swap; }
@font-face { font-family: '${family}'; font-weight: 500; font-style: normal;
  src: url('/fonts/${slug}/${slug}-medium.woff2') format('woff2'),
       url('/fonts/${slug}/${slug}-medium.woff') format('woff'),
       url('/fonts/${slug}/${slug}-medium.otf') format('opentype'),
       url('/fonts/${slug}/${slug}-medium.ttf') format('truetype');
  font-display: swap; }
@font-face { font-family: '${family}'; font-weight: 700; font-style: normal;
  src: url('/fonts/${slug}/${slug}-bold.woff2') format('woff2'),
       url('/fonts/${slug}/${slug}-bold.woff') format('woff'),
       url('/fonts/${slug}/${slug}-bold.otf') format('opentype'),
       url('/fonts/${slug}/${slug}-bold.ttf') format('truetype');
  font-display: swap; }
@font-face { font-family: '${family}'; font-weight: 700; font-style: italic;
  src: url('/fonts/${slug}/${slug}-bolditalic.woff2') format('woff2'),
       url('/fonts/${slug}/${slug}-bolditalic.woff') format('woff'),
       url('/fonts/${slug}/${slug}-bolditalic.otf') format('opentype'),
       url('/fonts/${slug}/${slug}-bolditalic.ttf') format('truetype');
  font-display: swap; }
`;
    document.head.appendChild(style);
  }

  function loadGoogleFont(family) {
    if (loadedFonts.has(family)) return;
    loadedFonts.add(family);
    if (slugForFont(family)) {
      // Police locale → on déclare les @font-face qui pointent vers /fonts/<slug>/
      injectLocalFontFace(family);
      return;
    }
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.setAttribute('data-nmf-font', family);
    const url = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family).replace(/%20/g, '+')}:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500;1,700&display=swap`;
    link.href = url;
    document.head.appendChild(link);
  }
  function debouncedPersist() {
    clearTimeout(debouncedPersist._t);
    debouncedPersist._t = setTimeout(() => { pushHistory(); persistEditsFromDOM(); }, 380);
  }

  // ── Multi-selection ───────────────────────────────────────────────────
  function toggleMultiSelect(el) {
    if (multiSelected.has(el)) {
      multiSelected.delete(el);
      el.classList.remove('nmf-multi');
    } else {
      multiSelected.add(el);
      el.classList.add('nmf-multi');
    }
    currentEditable = el;
    // En multi-select on retire les poignées sur élément, on attache l'overlay bounding box
    if (multiSelected.size > 1) {
      detachHandles();
      attachMultiHandles();
    } else if (multiSelected.size === 1) {
      detachMultiHandles();
    } else {
      detachMultiHandles();
    }
    reportSelection();
  }
  function clearMultiSelect() {
    if (multiSelected.size === 0) return;
    multiSelected.forEach(el => el.classList.remove('nmf-multi'));
    multiSelected.clear();
    detachMultiHandles();
    // Si un élément focus subsiste, ré-attache ses handles
    if (currentEditable && document.activeElement === currentEditable) {
      attachHandlesTo(currentEditable);
    }
    reportSelection();
  }
  function reportSelection() {
    if (DASHBOARD_MODE) {
      if (multiSelected.size > 1) {
        postToParent({ type: 'multi-focus', count: multiSelected.size });
      } else if (currentEditable) {
        postToParent({ type: 'focus', el: describeFocus(currentEditable) });
      } else {
        postToParent({ type: 'no-focus' });
      }
    } else {
      // Inline mode → update inspector
      if (multiSelected.size > 1) {
        const target = document.querySelector('#nmf-target');
        if (target) target.textContent = `→ ${multiSelected.size} éléments sélectionnés`;
      } else if (currentEditable) {
        updateInspectorForFocus(currentEditable);
      }
    }
  }
  function attachMultiSelectHandler(el) {
    el.addEventListener('mousedown', e => {
      if (e.shiftKey || e.ctrlKey || e.metaKey) {
        e.preventDefault();
        e.stopPropagation();
        toggleMultiSelect(el);
      } else {
        clearMultiSelect();
      }
    });
  }

  // ── Poignées de redimensionnement sur l'élément focus ────────────────
  const HANDLE_DIRS = ['n','s','e','w','ne','nw','se','sw'];
  let activeHandlesOn = null;

  function getScale() {
    return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sc') || '1') || 1;
  }

  function attachHandlesTo(el) {
    if (!el) return;
    detachHandles();
    detachMultiHandles();
    // S'assure que le parent peut contenir les handles positionnés en absolu
    const cs = getComputedStyle(el);
    if (cs.position === 'static') {
      el.dataset.nmfRestorePos = '1';
      el.style.position = 'relative';
    }
    HANDLE_DIRS.forEach(dir => {
      const h = document.createElement('div');
      h.className = `nmf-handle nmf-handle-${dir}`;
      h.dataset.nmfHandle = dir;
      h.setAttribute('data-nmf-editor', 'true');
      h.setAttribute('contenteditable', 'false');
      h.addEventListener('mousedown', e => startResize(e, dir, el));
      el.appendChild(h);
    });
    // Badge "déplacer" (✥)
    const move = document.createElement('div');
    move.className = 'nmf-move-badge';
    move.setAttribute('data-nmf-editor', 'true');
    move.setAttribute('contenteditable', 'false');
    move.title = 'Glisse pour déplacer l\'élément';
    move.textContent = '✥';
    move.addEventListener('mousedown', e => startMove(e, el));
    el.appendChild(move);

    activeHandlesOn = el;
    console.log('[NMF Editor] handles attachés sur', el.tagName, el.dataset.nmfId || '(sans id)');
  }
  function detachHandles() {
    if (!activeHandlesOn) return;
    activeHandlesOn.querySelectorAll('.nmf-handle, .nmf-size-label, .nmf-move-badge').forEach(h => h.remove());
    if (activeHandlesOn.dataset.nmfRestorePos === '1') {
      activeHandlesOn.style.removeProperty('position');
      delete activeHandlesOn.dataset.nmfRestorePos;
    }
    activeHandlesOn = null;
  }

  // ── Resize spécifique image (pur W/H, ratio préservé sur coins) ──────
  function startImageResize(e, dir, el) {
    e.preventDefault();
    e.stopPropagation();
    const scale = getScale();
    const startX = e.clientX;
    const startY = e.clientY;
    const rect = el.getBoundingClientRect();
    const startW = rect.width / scale;
    const startH = rect.height / scale;
    const aspect = startW / startH;
    const isCorner = dir.length === 2;

    const label = document.createElement('div');
    label.className = 'nmf-size-label';
    label.setAttribute('data-nmf-editor', 'true');
    label.setAttribute('contenteditable', 'false');
    label.textContent = `${Math.round(startW)} × ${Math.round(startH)}`;
    // <img> ne peut pas avoir d'enfants → label dans le parent ; div wrap peut le contenir
    if (el.tagName === 'IMG') {
      el.parentNode.appendChild(label);
    } else {
      el.appendChild(label);
    }
    const updateLabelPos = () => {
      const r = el.getBoundingClientRect();
      label.style.position = 'fixed';
      label.style.left = (r.left + r.width / 2) + 'px';
      label.style.top  = (r.top - 36) + 'px';
      label.style.transform = 'translateX(-50%)';
    };
    updateLabelPos();

    function onMove(ev) {
      const dx = (ev.clientX - startX) / scale;
      const dy = (ev.clientY - startY) / scale;
      let newW = startW, newH = startH;
      if (dir.includes('e')) newW = startW + dx;
      if (dir.includes('w')) newW = startW - dx;
      if (dir.includes('s')) newH = startH + dy;
      if (dir.includes('n')) newH = startH - dy;
      newW = Math.max(20, newW);
      newH = Math.max(20, newH);
      if (isCorner) {
        // Préserve l'aspect ratio sur les coins (sauf si Shift)
        if (!ev.shiftKey) {
          if (Math.abs(dx) > Math.abs(dy)) newH = newW / aspect;
          else newW = newH * aspect;
        }
      }
      el.style.width = newW + 'px';
      el.style.height = newH + 'px';
      label.textContent = `${Math.round(newW)} × ${Math.round(newH)}`;
      updateLabelPos();
      requestAnimationFrame(positionMultiOverlay);
    }
    function onUp() {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      label.remove();
      pushHistory(); persistEditsFromDOM(); throttledReportFocus();
    }
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  }

  // ── Drag to move ──────────────────────────────────────────────────────
  function startMove(e, el) {
    e.preventDefault();
    e.stopPropagation();
    const scale = getScale();
    const startX = e.clientX;
    const startY = e.clientY;
    const cs = getComputedStyle(el);
    // Lit la position courante (left/top inline ou computed)
    const startLeft = parseFloat(el.style.left) || (cs.position !== 'static' ? parseFloat(cs.left) || 0 : 0);
    const startTop  = parseFloat(el.style.top)  || (cs.position !== 'static' ? parseFloat(cs.top)  || 0 : 0);

    // Étiquette flottante avec la nouvelle position
    const label = document.createElement('div');
    label.className = 'nmf-size-label';
    label.setAttribute('data-nmf-editor', 'true');
    label.setAttribute('contenteditable', 'false');
    label.textContent = `↔ ${Math.round(startLeft)}, ${Math.round(startTop)}`;
    el.appendChild(label);

    function onMove(ev) {
      const dx = (ev.clientX - startX) / scale;
      const dy = (ev.clientY - startY) / scale;
      const nl = startLeft + dx;
      const nt = startTop + dy;
      el.style.left = nl + 'px';
      el.style.top  = nt + 'px';
      label.textContent = `↔ ${Math.round(nl)}, ${Math.round(nt)}`;
    }
    function onUp() {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      label.remove();
      pushHistory();
      persistEditsFromDOM();
      throttledReportFocus();
    }
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  }

  // ── Multi-selection bounding box + handles ────────────────────────────
  let activeMultiOverlay = null;
  function getMultiBounds() {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    multiSelected.forEach(el => {
      const r = el.getBoundingClientRect();
      minX = Math.min(minX, r.left);
      minY = Math.min(minY, r.top);
      maxX = Math.max(maxX, r.right);
      maxY = Math.max(maxY, r.bottom);
    });
    return { minX, minY, maxX, maxY };
  }
  function attachMultiHandles() {
    detachMultiHandles();
    if (multiSelected.size <= 1) return;
    const overlay = document.createElement('div');
    overlay.className = 'nmf-multi-overlay';
    overlay.setAttribute('data-nmf-editor', 'true');
    document.body.appendChild(overlay);

    HANDLE_DIRS.forEach(dir => {
      const h = document.createElement('div');
      h.className = `nmf-handle nmf-handle-${dir}`;
      h.dataset.nmfHandle = dir;
      h.setAttribute('data-nmf-editor', 'true');
      h.addEventListener('mousedown', e => startMultiResize(e, dir));
      overlay.appendChild(h);
    });

    const label = document.createElement('div');
    label.className = 'nmf-multi-overlay-label';
    label.setAttribute('data-nmf-editor', 'true');
    label.textContent = `${multiSelected.size} éléments`;
    overlay.appendChild(label);

    activeMultiOverlay = overlay;
    positionMultiOverlay();
    // Resync sur resize/scroll
    window.addEventListener('resize', positionMultiOverlay);
    window.addEventListener('scroll', positionMultiOverlay, true);
  }
  function detachMultiHandles() {
    if (!activeMultiOverlay) return;
    activeMultiOverlay.remove();
    activeMultiOverlay = null;
    window.removeEventListener('resize', positionMultiOverlay);
    window.removeEventListener('scroll', positionMultiOverlay, true);
  }
  function positionMultiOverlay() {
    if (!activeMultiOverlay || multiSelected.size === 0) return;
    const b = getMultiBounds();
    activeMultiOverlay.style.left   = b.minX + 'px';
    activeMultiOverlay.style.top    = b.minY + 'px';
    activeMultiOverlay.style.width  = (b.maxX - b.minX) + 'px';
    activeMultiOverlay.style.height = (b.maxY - b.minY) + 'px';
  }
  function startMultiResize(e, dir) {
    e.preventDefault();
    e.stopPropagation();
    const scale = getScale();
    const startX = e.clientX;
    const startY = e.clientY;
    const startBounds = getMultiBounds();
    const startW = (startBounds.maxX - startBounds.minX) / scale;
    const startH = (startBounds.maxY - startBounds.minY) / scale;

    // Snapshot des valeurs initiales par élément
    const startData = new Map();
    multiSelected.forEach(el => {
      const cs = getComputedStyle(el);
      startData.set(el, {
        fontSize: parseFloat(cs.fontSize) || 90,
        letterSpacing: cs.letterSpacing === 'normal' ? 0 : (parseFloat(cs.letterSpacing) || 0),
        padTop: parseFloat(cs.paddingTop) || 0,
        padRight: parseFloat(cs.paddingRight) || 0,
        padBottom: parseFloat(cs.paddingBottom) || 0,
        padLeft: parseFloat(cs.paddingLeft) || 0,
        inlineLh: el.style.lineHeight && el.style.lineHeight.endsWith('px') ? parseFloat(el.style.lineHeight) : null,
      });
    });

    function onMove(ev) {
      const dx = (ev.clientX - startX) / scale;
      const dy = (ev.clientY - startY) / scale;
      let widthDelta = 0, heightDelta = 0;
      if (dir.includes('e')) widthDelta = dx;
      if (dir.includes('w')) widthDelta = -dx;
      if (dir.includes('s')) heightDelta = dy;
      if (dir.includes('n')) heightDelta = -dy;
      const newW = Math.max(40, startW + widthDelta);
      const newH = Math.max(40, startH + heightDelta);
      let ratio = 1;
      const hasW = widthDelta !== 0, hasH = heightDelta !== 0;
      if (hasW && hasH) ratio = ((newW / startW) + (newH / startH)) / 2;
      else if (hasW) ratio = newW / startW;
      else if (hasH) ratio = newH / startH;
      ratio = Math.max(0.15, Math.min(8, ratio));

      multiSelected.forEach(el => {
        const s = startData.get(el);
        if (!s) return;
        el.style.fontSize = Math.max(8, Math.min(400, s.fontSize * ratio)) + 'px';
        el.style.letterSpacing = (s.letterSpacing * ratio) + 'px';
        el.style.paddingTop    = (s.padTop    * ratio) + 'px';
        el.style.paddingRight  = (s.padRight  * ratio) + 'px';
        el.style.paddingBottom = (s.padBottom * ratio) + 'px';
        el.style.paddingLeft   = (s.padLeft   * ratio) + 'px';
        if (s.inlineLh !== null) el.style.lineHeight = (s.inlineLh * ratio) + 'px';
      });

      // Update overlay
      requestAnimationFrame(positionMultiOverlay);
      activeMultiOverlay.querySelector('.nmf-multi-overlay-label').textContent =
        `${multiSelected.size} éléments · ${Math.round(ratio * 100)}%`;
    }
    function onUp() {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      pushHistory();
      persistEditsFromDOM();
      throttledReportFocus();
    }
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  }

  function startResize(e, dir, el) {
    // Images : resize pur width/height + aspect ratio si coin
    if (el.tagName === 'IMG' || isImageWrap(el)) return startImageResize(e, dir, el);

    e.preventDefault();
    e.stopPropagation();
    const scale = getScale();
    const startX = e.clientX;
    const startY = e.clientY;
    const rect = el.getBoundingClientRect();
    const startW = rect.width / scale;
    const startH = rect.height / scale;
    const cs = getComputedStyle(el);
    const startFontSize = parseFloat(cs.fontSize) || 90;
    const startLetterSpacing = cs.letterSpacing === 'normal' ? 0 : (parseFloat(cs.letterSpacing) || 0);

    // Si line-height est explicitement set en px (pas unitless), on le scale aussi
    const inlineLineHeight = el.style.lineHeight;
    const startLineHeightPx = inlineLineHeight && inlineLineHeight.endsWith('px') ? parseFloat(inlineLineHeight) : null;

    // Si paddings sont set, on les scale
    const startPad = {
      top:    parseFloat(cs.paddingTop) || 0,
      right:  parseFloat(cs.paddingRight) || 0,
      bottom: parseFloat(cs.paddingBottom) || 0,
      left:   parseFloat(cs.paddingLeft) || 0,
    };

    // Label flottant montrant la taille de police live
    const label = document.createElement('div');
    label.className = 'nmf-size-label';
    label.setAttribute('data-nmf-editor', 'true');
    label.setAttribute('contenteditable', 'false');
    label.textContent = `${Math.round(startFontSize)}px · 100%`;
    el.appendChild(label);

    function onMove(ev) {
      const dx = (ev.clientX - startX) / scale;
      const dy = (ev.clientY - startY) / scale;

      // Direction effective : combien le user a tiré dans chaque axe
      let widthDelta = 0, heightDelta = 0;
      if (dir.includes('e')) widthDelta = dx;
      if (dir.includes('w')) widthDelta = -dx;
      if (dir.includes('s')) heightDelta = dy;
      if (dir.includes('n')) heightDelta = -dy;

      const newW = Math.max(20, startW + widthDelta);
      const newH = Math.max(20, startH + heightDelta);

      // Ratio de scaling — moyenne des changements width/height pour un feeling naturel
      let ratio = 1;
      const hasW = widthDelta !== 0;
      const hasH = heightDelta !== 0;
      if (hasW && hasH) ratio = ((newW / startW) + (newH / startH)) / 2;
      else if (hasW)    ratio = newW / startW;
      else if (hasH)    ratio = newH / startH;
      ratio = Math.max(0.15, Math.min(8, ratio));

      const newFontSize = Math.max(8, Math.min(400, startFontSize * ratio));
      el.style.fontSize = newFontSize + 'px';
      el.style.letterSpacing = (startLetterSpacing * ratio) + 'px';
      if (startLineHeightPx !== null) {
        el.style.lineHeight = (startLineHeightPx * ratio) + 'px';
      }
      // Scale les paddings inline aussi (effet Canva — le bloc respire pareil)
      el.style.paddingTop    = (startPad.top    * ratio) + 'px';
      el.style.paddingRight  = (startPad.right  * ratio) + 'px';
      el.style.paddingBottom = (startPad.bottom * ratio) + 'px';
      el.style.paddingLeft   = (startPad.left   * ratio) + 'px';

      label.textContent = `${Math.round(newFontSize)}px · ${Math.round(ratio * 100)}%`;
    }
    function onUp() {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      label.remove();
      pushHistory();
      persistEditsFromDOM();
      throttledReportFocus();
    }
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  }

  // ── Marquee (drag-to-select rectangle, à la Figma) ────────────────────
  let marqueeStart = null;
  let marqueeEl = null;
  let marqueeAdditive = false;

  function setupMarquee() {
    document.addEventListener('mousedown', onDocMouseDown);
  }
  function onDocMouseDown(e) {
    if (e.button !== 0) return;
    if (!editMode && !DASHBOARD_MODE) return;
    // Skip si clic sur un texte éditable (le handler du texte prend le relais)
    if (e.target.closest && e.target.closest('[contenteditable="true"]')) return;
    // Skip si clic dans l'UI éditeur ou nav
    if (e.target.closest && e.target.closest('.nmf-ed-bar, .nmf-ed-inspector, .nav, .ctr, .caption-block, .nmf-marquee, button, input, select, textarea')) return;
    // Démarrer un marquee
    marqueeStart = { x: e.clientX, y: e.clientY };
    marqueeAdditive = e.shiftKey || e.ctrlKey || e.metaKey;
    marqueeEl = document.createElement('div');
    marqueeEl.className = 'nmf-marquee';
    marqueeEl.style.cssText = `position: fixed; left: ${e.clientX}px; top: ${e.clientY}px; width: 0; height: 0;
      background: rgba(123,79,224,0.10); border: 1.5px dashed ${VIOLET}; pointer-events: none;
      z-index: 99999; border-radius: 2px;`;
    document.body.appendChild(marqueeEl);
    document.addEventListener('mousemove', onMarqueeMove);
    document.addEventListener('mouseup', onMarqueeUp, { once: true });
    // Empêche la sélection texte parasite
    e.preventDefault();
  }
  function onMarqueeMove(e) {
    if (!marqueeStart || !marqueeEl) return;
    const x = Math.min(marqueeStart.x, e.clientX);
    const y = Math.min(marqueeStart.y, e.clientY);
    const w = Math.abs(e.clientX - marqueeStart.x);
    const h = Math.abs(e.clientY - marqueeStart.y);
    marqueeEl.style.left = x + 'px';
    marqueeEl.style.top = y + 'px';
    marqueeEl.style.width = w + 'px';
    marqueeEl.style.height = h + 'px';
  }
  function onMarqueeUp(e) {
    document.removeEventListener('mousemove', onMarqueeMove);
    if (!marqueeEl) return;
    const rect = marqueeEl.getBoundingClientRect();
    const tiny = rect.width < 5 && rect.height < 5;
    marqueeEl.remove();
    marqueeEl = null;
    marqueeStart = null;

    // Petit clic dans le vide → désélectionne tout + cache le cadre + blur
    if (tiny) {
      if (!marqueeAdditive) {
        clearMultiSelect();
        detachHandles();
        detachMultiHandles();
        if (currentEditable) {
          try { currentEditable.blur(); } catch {}
          currentEditable = null;
          if (DASHBOARD_MODE) postToParent({ type: 'no-focus' });
        }
      }
      return;
    }

    if (!marqueeAdditive) clearMultiSelect();

    // Sélectionne tous les éditables qui intersectent le rect
    let added = 0;
    getAllEditables().forEach(el => {
      const r = el.getBoundingClientRect();
      const intersects = !(r.right < rect.left || r.left > rect.right || r.bottom < rect.top || r.top > rect.bottom);
      if (intersects && !multiSelected.has(el)) {
        multiSelected.add(el);
        el.classList.add('nmf-multi');
        currentEditable = el;
        added++;
      }
    });
    if (added > 0) {
      detachHandles();
      if (multiSelected.size > 1) attachMultiHandles();
      reportSelection();
    }
  }

  // ── Actions sur sélection ─────────────────────────────────────────────
  function applyColor(hex) {
    const sel = window.getSelection();
    if (sel && sel.rangeCount && !sel.isCollapsed && isSelectionInsideEditable(sel)) {
      wrapSelection({ color: hex });
    } else {
      const ts = ensureTargets(); if (!ts) return;
      ts.forEach(el => { el.style.color = hex; });
    }
    pushHistory(); persistEditsFromDOM();
  }
  function toggleBold() {
    if (!ensureSelectionInEditable()) return;
    document.execCommand('styleWithCSS', false, true);
    document.execCommand('bold');
    pushHistory(); persistEditsFromDOM();
  }
  function toggleItalic() {
    if (!ensureSelectionInEditable()) return;
    document.execCommand('styleWithCSS', false, true);
    document.execCommand('italic');
    pushHistory(); persistEditsFromDOM();
  }
  function toggleUnderline() {
    if (!ensureSelectionInEditable()) return;
    document.execCommand('styleWithCSS', false, true);
    document.execCommand('underline');
    pushHistory(); persistEditsFromDOM();
  }
  function wrapItalicViolet() {
    if (!ensureSelectionInEditable()) return;
    wrapSelection({ color: VIOLET, fontStyle: 'italic', fontWeight: '400' });
    pushHistory(); persistEditsFromDOM();
  }
  function stripInlineStyles() {
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount || sel.isCollapsed) {
      if (currentEditable) {
        currentEditable.querySelectorAll('[style]').forEach(el => el.removeAttribute('style'));
        flashStatus('Styles inline retirés');
      } else {
        flashStatus('Sélectionne ou clique un texte', 'warn');
        return;
      }
    } else {
      const range = sel.getRangeAt(0);
      const frag = range.cloneContents();
      frag.querySelectorAll('[style]').forEach(el => el.removeAttribute('style'));
      range.deleteContents();
      range.insertNode(frag);
    }
    pushHistory(); persistEditsFromDOM();
  }
  function isSelectionInsideEditable(sel) {
    const node = sel.anchorNode; if (!node) return false;
    const target = node.nodeType === 1 ? node : node.parentElement;
    return !!target.closest('[contenteditable="true"]');
  }
  function ensureSelectionInEditable() {
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount || sel.isCollapsed || !isSelectionInsideEditable(sel)) {
      flashStatus('Sélectionne du texte d\'abord', 'warn');
      return false;
    }
    return true;
  }
  function wrapSelection(styles) {
    const sel = window.getSelection(); if (!sel || !sel.rangeCount) return;
    const range = sel.getRangeAt(0);
    const wrap = document.createElement('span');
    // setProperty avec conversion camelCase→kebab-case ; gère bien les -webkit- prefix
    Object.entries(styles).forEach(([k, v]) => {
      let kebab = k.replace(/[A-Z]/g, m => '-' + m.toLowerCase());
      if (kebab.startsWith('webkit-')) kebab = '-' + kebab;
      wrap.style.setProperty(kebab, String(v));
    });
    try {
      range.surroundContents(wrap);
    } catch {
      // Range traverse plusieurs éléments → extract+insert + propage styles aux descendants
      const contents = range.extractContents();
      wrap.appendChild(contents);
      range.insertNode(wrap);
      // Propage les styles "fillables" sur descendants pour que le gradient touche aussi
      // les éléments traversés (cf. <span style="color: violet"> dedans)
      if (styles.backgroundImage) {
        wrap.querySelectorAll('*').forEach(child => {
          const hasText = Array.from(child.childNodes).some(n => n.nodeType === 3 && n.textContent.trim());
          if (hasText) {
            Object.entries(styles).forEach(([k, v]) => {
              let kebab = k.replace(/[A-Z]/g, m => '-' + m.toLowerCase());
              if (kebab.startsWith('webkit-')) kebab = '-' + kebab;
              child.style.setProperty(kebab, String(v));
            });
          }
        });
      }
    }
    sel.removeAllRanges();
  }

  // ── Fond de slide ─────────────────────────────────────────────────────
  function setSlideBackground(value) {
    const slide = document.querySelector('.slide.on');
    if (!slide) { flashStatus('Aucune slide active', 'warn'); return; }
    slide.style.background = value;
    slide.dataset.nmfBg = value;
    slide.classList.toggle('dark-slide', !isLightBackground(value));
    persistSlideBg(activeSlideIndex(), value);
    updateBgSwatchesForActiveSlide();
    flashStatus('Fond mis à jour');
    pushHistory();
  }

  // ── Couleur du quadrillage Style 2 (papier-marker) ────────────────────
  // Set --grid-line / --grid-line-strong sur :root pour piloter globalement
  // tous les .grid-bg du carousel. Accepte un hex (#RRGGBB) ou un rgb/rgba.
  function setGridColor(value) {
    if (!value || typeof value !== 'string') return;
    const root = document.documentElement;
    let r = 80, g = 100, b = 140; // defaults
    const hex = value.match(/^#([0-9a-f]{6})$/i);
    const rgb = value.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
    if (hex) {
      const n = parseInt(hex[1], 16);
      r = (n >> 16) & 0xff; g = (n >> 8) & 0xff; b = n & 0xff;
    } else if (rgb) {
      r = +rgb[1]; g = +rgb[2]; b = +rgb[3];
    }
    const thin   = `rgba(${r},${g},${b},0.22)`;
    const strong = `rgba(${r},${g},${b},0.32)`;
    root.style.setProperty('--grid-line', thin);
    root.style.setProperty('--grid-line-strong', strong);
    edits.gridColor = value;
    saveEditsLocal();
    postToParent({ type: 'grid-color-changed', color: value });
    flashStatus && flashStatus('Quadrillage mis à jour');
    pushHistory();
  }

  // Réapplique la couleur de grille mémorisée au boot
  function applyPersistedGridColor() {
    if (edits.gridColor) setGridColor(edits.gridColor);
  }
  function isLightColor(hex) {
    const m = hex.match(/^#?([0-9a-f]{6})$/i); if (!m) return true;
    const n = parseInt(m[1], 16);
    const r = (n >> 16) & 0xff, g = (n >> 8) & 0xff, b = n & 0xff;
    return (0.299 * r + 0.587 * g + 0.114 * b) > 140;
  }
  function isLightBackground(value) {
    if (!value || typeof value !== 'string') return true;
    // Pour un dégradé : moyenne de luminance de toutes les couleurs hex présentes
    const hexes = value.match(/#[0-9a-f]{6}/gi);
    if (hexes && hexes.length > 0) {
      const lights = hexes.map(h => isLightColor(h));
      const lightCount = lights.filter(Boolean).length;
      return lightCount >= lights.length / 2;
    }
    // rgb() fallback
    const rgb = value.match(/rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
    if (rgb) {
      const r = +rgb[1], g = +rgb[2], b = +rgb[3];
      return (0.299 * r + 0.587 * g + 0.114 * b) > 140;
    }
    return true;
  }
  function activeSlideIndex() {
    const slides = Array.from(document.querySelectorAll('.slide'));
    const on = slides.find(s => s.classList.contains('on'));
    return on ? slides.indexOf(on) : 0;
  }

  // ── Slide-change listener (resync swatches bg + cleanup handles slide cachée) ──
  function hookSlideChange() {
    const obs = new MutationObserver(() => {
      if (editMode) updateBgSwatchesForActiveSlide();
      // Si la slide active a changé et que l'élément focus est dans une slide cachée → détache tout
      if (currentEditable && !currentEditable.closest('.slide.on')) {
        detachHandles();
        detachMultiHandles();
        try { currentEditable.blur(); } catch {}
        currentEditable = null;
        clearMultiSelect();
        if (DASHBOARD_MODE) postToParent({ type: 'no-focus' });
      }
    });
    document.querySelectorAll('.slide').forEach(s => obs.observe(s, { attributes: true, attributeFilter: ['class'] }));
  }

  // ── Restore ───────────────────────────────────────────────────────────
  function restoreEdits() {
    // Réattache les handlers aux images persistées (de carousels sauvegardés)
    document.querySelectorAll('[data-nmf-image]').forEach(wrap => attachImageElementHandlers(wrap));
    ensureIds();
    if (edits.texts) {
      Object.entries(edits.texts).forEach(([id, html]) => {
        const el = document.querySelector(`[data-nmf-id="${id}"]`);
        if (el && typeof html === 'string') el.innerHTML = html;
      });
    }
    if (edits.styles) {
      Object.entries(edits.styles).forEach(([id, style]) => {
        const el = document.querySelector(`[data-nmf-id="${id}"]`);
        if (el && style) el.setAttribute('style', style);
      });
    }
    if (edits.slideBgs) {
      const slides = document.querySelectorAll('.slide');
      Object.entries(edits.slideBgs).forEach(([idx, value]) => {
        const slide = slides[idx]; if (!slide) return;
        slide.style.background = value;
        slide.dataset.nmfBg = value;
        slide.classList.toggle('dark-slide', !isLightBackground(value));
      });
    }
  }
  function resetAll() {
    if (!confirm('Effacer toutes les modifs locales (non sauvegardées sur disque) ?')) return;
    localStorage.removeItem(STORAGE_KEY);
    edits = {};
    location.reload();
  }

  // ── Save to disk ──────────────────────────────────────────────────────
  async function saveToDisk() {
    flashStatus('Sauvegarde…', 'warn');
    const html = serializeCleanHtml();
    const file = 'public' + location.pathname; // → public/carousels/<...>.html
    try {
      const res = await fetch(`${BRIDGE_URL}/save-carousel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ file, html }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        flashStatus(`✓ ${(data.bytes / 1024).toFixed(1)} KB sauvés`, 'ok');
        edits = {};
        localStorage.removeItem(STORAGE_KEY);
      } else {
        flashStatus(`Erreur : ${data.error || 'inconnue'}`, 'err');
      }
    } catch {
      flashStatus('Bridge offline', 'err');
    }
  }
  function serializeCleanHtml() {
    const root = document.documentElement.cloneNode(true);
    // 1. Supprime tous les nodes éditeur (handles, toolbar, inspecteur, overlays, fontfaces injectées)
    root.querySelectorAll('[data-nmf-editor]').forEach(el => el.remove());
    // 2. Retire les attributs runtime
    root.querySelectorAll('[contenteditable]').forEach(el => el.removeAttribute('contenteditable'));
    root.querySelectorAll('[data-nmf-id]').forEach(el => el.removeAttribute('data-nmf-id'));
    root.querySelectorAll('[data-nmf-handle]').forEach(el => el.removeAttribute('data-nmf-handle'));
    root.querySelectorAll('[data-nmf-orphan]').forEach(el => el.removeAttribute('data-nmf-orphan'));
    root.querySelectorAll('[data-nmf-restore-pos]').forEach(el => el.removeAttribute('data-nmf-restore-pos'));
    root.querySelectorAll('[data-nmf-bg]').forEach(el => el.removeAttribute('data-nmf-bg'));
    // 3. Retire les classes éditeur
    root.querySelectorAll('.nmf-multi').forEach(el => el.classList.remove('nmf-multi'));
    const body = root.querySelector('body');
    if (body) body.classList.remove('nmf-edit-on', 'nmf-exporting');
    // 4. Retire le scale injecté en runtime sur <html>
    root.style.removeProperty('--sc');
    // 5. Retire les attributs injectés par les extensions navigateur (LanguageTool etc.)
    root.removeAttribute('data-lt-installed');
    root.removeAttribute('suppresshydrationwarning');
    return '<!DOCTYPE html>\n' + root.outerHTML;
  }

  // ── Export hook : on hide tout l'UI éditeur pendant export-png ────────
  function setupExportHook() {
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('#nmf-export-btn');
      if (!btn) return;
      exporting = true;
      document.body.classList.add('nmf-exporting');
      // restore après que l'export ait fini (status text "✓ X slides exportées")
      const status = document.getElementById('nmf-export-status');
      if (!status) { setTimeout(restoreAfterExport, 30000); return; }
      const obs = new MutationObserver(() => {
        if (status.textContent.includes('✓') || status.textContent.includes('Erreur')) {
          obs.disconnect();
          setTimeout(restoreAfterExport, 250);
        }
      });
      obs.observe(status, { childList: true, characterData: true, subtree: true });
    }, true);
  }
  function restoreAfterExport() {
    exporting = false;
    document.body.classList.remove('nmf-exporting');
  }

  // ── Keyboard shortcuts ────────────────────────────────────────────────
  function onKeyDown(e) {
    const ctrl = e.ctrlKey || e.metaKey;
    if (!ctrl) return;
    const k = e.key.toLowerCase();
    if (k === 'e') { e.preventDefault(); toggleEditMode(); return; }
    if (!editMode) return;
    if (k === 'z' && !e.shiftKey) { e.preventDefault(); undo(); return; }
    if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); redo(); return; }
    if (k === 's') { e.preventDefault(); saveToDisk(); return; }
    if (k === 'b') { e.preventDefault(); toggleBold(); return; }
    if (k === 'i' && !e.shiftKey) { e.preventDefault(); toggleItalic(); return; }
    if (k === 'v' && e.shiftKey) { e.preventDefault(); wrapItalicViolet(); return; }
  }

  // ── Dashboard mode (iframe controlled by /edit/[file]) ────────────────
  const DASHBOARD_MODE = new URLSearchParams(location.search).get('dashboard') === '1';
  // ── Preview mode (galerie thumbnails) — affiche slide 1, pas d'UI ──────
  const PREVIEW_MODE = new URLSearchParams(location.search).get('preview') === '1';

  function postToParent(msg) {
    try { window.parent.postMessage({ source: 'nmf-carousel', ...msg }, '*'); } catch {}
  }
  function describeFocus(el) {
    const cs = getComputedStyle(el);
    const isImg = isImageWrap(el) || el.tagName === 'IMG';
    return {
      id: el.dataset.nmfId,
      label: isImg ? `🖼 image` : describeEl(el),
      isImage: isImg,
      fontSize: Math.round(parseFloat(cs.fontSize)),
      fontWeight: parseInt(cs.fontWeight, 10) || 400,
      lineHeight: cs.lineHeight === 'normal' ? 1.2 : parseFloat(cs.lineHeight) / parseFloat(cs.fontSize),
      letterSpacing: cs.letterSpacing === 'normal' ? 0 : parseFloat(cs.letterSpacing) || 0,
      textAlign: cs.textAlign === 'start' ? 'left' : cs.textAlign,
      color: cs.color,
      zIndex: parseInt(cs.zIndex, 10) || 0,
    };
  }
  function reportSelectionState() {
    if (!DASHBOARD_MODE) return;
    const states = {
      bold: document.queryCommandState && document.queryCommandState('bold'),
      italic: document.queryCommandState && document.queryCommandState('italic'),
      underline: document.queryCommandState && document.queryCommandState('underline'),
    };
    postToParent({ type: 'selection-state', states });
  }
  function reportSelectionRect() {
    if (!DASHBOARD_MODE) return;
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || sel.isCollapsed) {
      postToParent({ type: 'selection-empty' });
      return;
    }
    const node = sel.anchorNode;
    const container = node && (node.nodeType === 1 ? node : node.parentElement);
    if (!container || !container.closest || !container.closest('[contenteditable="true"]')) {
      postToParent({ type: 'selection-empty' });
      return;
    }
    const range = sel.getRangeAt(0);
    const r = range.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) {
      postToParent({ type: 'selection-empty' });
      return;
    }
    // Le scaling --sc affecte les coords du DOM ; getBoundingClientRect reflète déjà l'échelle visuelle
    postToParent({ type: 'selection-rect', rect: { x: r.left, y: r.top, width: r.width, height: r.height } });
  }
  function reportSlideChange() {
    if (!DASHBOARD_MODE) return;
    const slide = document.querySelector('.slide.on');
    if (!slide) return;
    const idx = activeSlideIndex();
    // Pour les dégradés on renvoie la valeur appliquée (dataset.nmfBg) ; sinon couleur hex
    const inline = slide.style.background || '';
    const isGradient = /gradient\(/i.test(inline) || /gradient\(/i.test(slide.dataset.nmfBg || '');
    const bg = isGradient
      ? (slide.dataset.nmfBg || inline)
      : rgbToHex(slide.style.backgroundColor || getComputedStyle(slide).backgroundColor);
    postToParent({ type: 'slide-change', idx, bg, total: document.querySelectorAll('.slide').length });
  }

  function initDashboardMode() {
    // CSS minimal — pas de toolbar/inspector, le parent gère
    const s = document.createElement('style');
    s.setAttribute('data-nmf-editor', 'true');
    s.textContent = `
/* Fond sombre comme le viewer inline → le slide beige pop au lieu de se fondre */
body { background: #1A1A1A !important; margin: 0 !important; padding: 24px 0 48px !important; min-height: 100vh;
       display: flex; flex-direction: column; align-items: center; justify-content: flex-start;
       gap: 28px; overflow-x: hidden; overflow-y: auto; }
.sc-wrap { cursor: default !important; box-shadow: 0 18px 70px -8px rgba(0,0,0,0.5) !important; overflow: visible !important; flex-shrink: 0; }
.nav, .ctr { display: none !important; }
/* Caption Instagram visible et scrollable sous la slide en mode dashboard,
   pour permettre la lecture/copie de la description sans quitter l'éditeur */
.caption-block { display: block !important; max-width: min(960px, 92vw) !important; width: 92vw !important; flex-shrink: 0; }
.slide { overflow: visible !important; }
.slide [contenteditable="true"] { outline: 1px dashed rgba(123,79,224,0.4); outline-offset: 4px; cursor: text; }
.slide [contenteditable="true"]:hover { outline-color: ${VIOLET}; background: rgba(123,79,224,0.04); }
.slide [contenteditable="true"]:focus { outline: 2px solid ${VIOLET}; outline-offset: 4px; background: rgba(123,79,224,0.06); }
.slide [contenteditable="true"].nmf-multi { outline: 2.5px solid ${VIOLET} !important; outline-offset: 5px !important; background: rgba(123,79,224,0.11) !important; }
/* === Export mode (dashboard) — kill TOUT ce qui ressemble à un cadre éditeur === */
body.nmf-exporting .nmf-handle,
body.nmf-exporting .nmf-move-badge,
body.nmf-exporting .nmf-size-label,
body.nmf-exporting .nmf-multi-overlay { display: none !important; }
body.nmf-exporting [contenteditable],
body.nmf-exporting [contenteditable]:hover,
body.nmf-exporting [contenteditable]:focus,
body.nmf-exporting [contenteditable]:focus-visible,
body.nmf-exporting [contenteditable].nmf-multi,
body.nmf-exporting .slide [contenteditable="true"],
body.nmf-exporting .slide [contenteditable="true"]:hover,
body.nmf-exporting .slide [contenteditable="true"]:focus,
body.nmf-exporting .slide [contenteditable="true"]:focus-visible,
body.nmf-exporting .slide [contenteditable="true"].nmf-multi,
body.nmf-exporting [data-nmf-image] {
  outline: none !important;
  outline-color: transparent !important;
  outline-width: 0 !important;
  background-color: transparent !important;
  box-shadow: none !important;
}
/* Préserve les background-image (dégradés texte) qu'on a posés en mode édition */
body.nmf-exporting [style*="background-image"] { background-color: transparent !important; }

/* Poignées de resize (CSS dupliqué ici car injectStyles() pas appelé en dashboard mode) */
.nmf-handle {
  position: absolute !important;
  width: 16px !important; height: 16px !important;
  background: #fff !important;
  border: 3px solid ${VIOLET} !important;
  border-radius: 3px !important;
  z-index: 99999 !important;
  box-shadow: 0 2px 8px rgba(0,0,0,0.35) !important;
  transition: background .12s, transform .12s !important;
  display: block !important;
  opacity: 1 !important;
  pointer-events: auto !important;
}
.nmf-handle:hover { background: ${VIOLET} !important; transform: scale(1.3) !important; }
.nmf-handle-n  { top: -10px !important;    left: 50%   !important; margin-left: -8px !important; cursor: n-resize; }
.nmf-handle-s  { bottom: -10px !important; left: 50%   !important; margin-left: -8px !important; cursor: s-resize; }
.nmf-handle-e  { top: 50%     !important; right: -10px !important; margin-top: -8px !important;  cursor: e-resize; }
.nmf-handle-w  { top: 50%     !important; left: -10px  !important; margin-top: -8px !important;  cursor: w-resize; }
.nmf-handle-ne { top: -10px !important;    right: -10px !important; cursor: ne-resize; }
.nmf-handle-nw { top: -10px !important;    left: -10px  !important; cursor: nw-resize; }
.nmf-handle-se { bottom: -10px !important; right: -10px !important; cursor: se-resize; }
.nmf-handle-sw { bottom: -10px !important; left: -10px  !important; cursor: sw-resize; }
.nmf-size-label {
  position: absolute; top: -32px; left: 50%; transform: translateX(-50%);
  background: ${VIOLET}; color: #fff; padding: 4px 10px; border-radius: 5px;
  font-family: 'DM Sans', sans-serif; font-size: 12px; font-weight: 500;
  letter-spacing: 0.5px; white-space: nowrap; pointer-events: none;
  z-index: 99999; box-shadow: 0 2px 8px rgba(0,0,0,0.3);
}
.nmf-move-badge {
  position: absolute !important; top: -38px !important; right: -10px !important;
  width: 26px !important; height: 26px !important;
  background: ${VIOLET} !important; color: #fff !important;
  display: flex !important; align-items: center !important; justify-content: center !important;
  border-radius: 5px !important; cursor: move !important; z-index: 99999 !important;
  font-size: 15px !important; font-weight: bold !important;
  box-shadow: 0 2px 8px rgba(0,0,0,0.35) !important;
  user-select: none !important;
}
.nmf-move-badge:hover { background: #5a35b8 !important; transform: scale(1.1) !important; }
.nmf-multi-overlay {
  position: fixed; pointer-events: none; z-index: 99998;
  border: 2px dashed ${VIOLET}; border-radius: 3px;
  background: rgba(123,79,224,0.04);
}
.nmf-multi-overlay .nmf-handle { pointer-events: auto !important; }
.nmf-multi-overlay-label {
  position: absolute; top: -28px; left: 0;
  background: ${VIOLET}; color: #fff; padding: 3px 10px; border-radius: 4px;
  font-family: 'DM Sans', sans-serif; font-size: 11px; font-weight: 500;
  letter-spacing: 1px; text-transform: uppercase; pointer-events: none;
  z-index: 99999;
}
`;
    document.head.appendChild(s);

    preprocessAllSlides();
    ensureIds();
    restoreEdits();

    // Scale fitted (auto-fill viewport) × userZoom (Ctrl+molette)
    let fittedScale = 1;
    let userZoom = 1;
    function recomputeIframeScale() {
      const padding = 32;
      const availW = window.innerWidth - padding * 2;
      // On réserve un peu moins de hauteur pour que la caption en bas soit hint-visible
      // sans cacher la slide → l'utilisateur voit qu'il y a du contenu à scroller dessous
      const availH = window.innerHeight - padding * 2;
      fittedScale = Math.min(availW / 1080, availH / 1350, 1);
      const effective = fittedScale * userZoom;
      document.documentElement.style.setProperty('--sc', String(effective.toFixed(3)));
      // Scroll vertical TOUJOURS dispo (pour accéder à la caption Instagram sous la slide).
      // Scroll horizontal seulement si zoomé au-delà du fit.
      document.body.style.overflowY = 'auto';
      document.body.style.overflowX = userZoom > 1.001 ? 'auto' : 'hidden';
    }
    window.addEventListener('resize', recomputeIframeScale);
    recomputeIframeScale();
    // Ctrl+molette → zoom (Figma-style)
    document.addEventListener('wheel', e => {
      if (!(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      const delta = -e.deltaY * 0.0015;
      userZoom = Math.max(0.2, Math.min(4, userZoom + delta));
      recomputeIframeScale();
      if (typeof flashStatus === 'function') {
        // pas de flashStatus en mode dashboard mais on peut envoyer au parent
      }
    }, { passive: false });

    // Make everything editable always
    getAllEditables().forEach(el => {
      el.setAttribute('contenteditable', 'true');
      el.addEventListener('focus', e => {
        currentEditable = e.currentTarget;
        // Si on focus un élément hors multi-selection, on conserve l'état multi pour permettre le ctrl+click
        if (multiSelected.size <= 1) {
          postToParent({ type: 'focus', el: describeFocus(currentEditable) });
          attachHandlesTo(currentEditable);
        }
      });
      el.addEventListener('blur', () => { /* on conserve currentEditable */ });
      el.addEventListener('input', () => {
        clearTimeout(onElInput._t);
        onElInput._t = setTimeout(() => { pushHistory(); persistEditsFromDOM(); }, 380);
      });
      attachMultiSelectHandler(el);
    });

    // Désactive l'avancement par clic du sc-wrap
    const wrap = document.querySelector('.sc-wrap');
    if (wrap) { wrap.onclick = null; wrap.style.cursor = 'default'; }

    // Listen for commands from parent
    window.addEventListener('message', e => {
      const m = e.data;
      if (!m || m.source !== 'nmf-dashboard') return;
      handleCommand(m);
    });

    // Selection change → report style state + bounding rect pour bubble menu
    document.addEventListener('selectionchange', () => {
      clearTimeout(reportSelectionState._t);
      reportSelectionState._t = setTimeout(() => {
        reportSelectionState();
        reportSelectionRect();
      }, 60);
    });

    // Slide change → notify parent
    hookSlideChange();
    const slideObs = new MutationObserver(reportSlideChange);
    document.querySelectorAll('.slide').forEach(s => slideObs.observe(s, { attributes: true, attributeFilter: ['class'] }));

    setupExportHook();
    setupMarquee();
    applyPersistedGridColor();
    pushHistory(); // snapshot initial
    const exportQ = window.__nmfExport && window.__nmfExport.getQuality ? window.__nmfExport.getQuality() : 2;
    postToParent({ type: 'ready', total: document.querySelectorAll('.slide').length, file: location.pathname, gridColor: edits.gridColor || null, exportQuality: exportQ });
    reportSlideChange();
  }

  function handleCommand(m) {
    const { cmd, value } = m;
    if (cmd === 'setFontSize') return setFontSize(value);
    if (cmd === 'setLineHeight') return setLineHeight(value);
    if (cmd === 'setTracking') return setTracking(value);
    if (cmd === 'setAlign') return setAlign(value);
    if (cmd === 'bumpFontSize') return bumpFontSize(value);
    if (cmd === 'setFontFamily') return setFontFamily(value);
    if (cmd === 'setFontWeight') return setFontWeight(value);
    if (cmd === 'setTextShadow') return setTextShadow(value);
    if (cmd === 'applyGradient') return applyGradient(value);
    if (cmd === 'clearGradient') return clearGradient();
    if (cmd === 'applyStyles') return applyStyles(value);
    if (cmd === 'duplicateElement') return duplicateElement();
    if (cmd === 'deleteElement') return deleteElement();
    if (cmd === 'bringForward') return changeZIndex(+1);
    if (cmd === 'sendBackward') return changeZIndex(-1);
    if (cmd === 'bringToFront') return setZIndexAbsolute(999);
    if (cmd === 'sendToBack') return setZIndexAbsolute(0);
    if (cmd === 'insertImage') return insertImage(value);
    if (cmd === 'toggleBold') return toggleBold();
    if (cmd === 'toggleItalic') return toggleItalic();
    if (cmd === 'toggleUnderline') return toggleUnderline();
    if (cmd === 'wrapItalicViolet') return wrapItalicViolet();
    if (cmd === 'stripInlineStyles') return stripInlineStyles();
    if (cmd === 'applyColor') return applyColor(value);
    if (cmd === 'setSlideBg') return setSlideBackground(value);
    if (cmd === 'setGridColor') return setGridColor(value);
    if (cmd === 'setExportQuality') {
      if (window.__nmfExport && window.__nmfExport.setQuality) {
        const q = window.__nmfExport.setQuality(value);
        postToParent({ type: 'export-quality-changed', quality: q });
      }
      return;
    }
    if (cmd === 'undo') return undo();
    if (cmd === 'redo') return redo();
    if (cmd === 'saveDisk') return saveToDiskAndReport();
    if (cmd === 'goToSlide') return goToSlide(value);
    if (cmd === 'resetAll') return resetAllNoConfirm();
    if (cmd === 'clearMultiSelect') return clearMultiSelect();
    if (cmd === 'exportPng') {
      const api = window.__nmfExport;
      if (!api) {
        postToParent({ type: 'save-error', error: 'export-png.js non chargé' });
        return;
      }
      // Active le mode export — cache outlines, handles, badges, contours
      document.body.classList.add('nmf-exporting');
      exporting = true;
      const run = value === 'current' ? api.exportCurrent()
                : Array.isArray(value) ? api.exportSlides(value)
                : api.exportAll();
      Promise.resolve(run).finally(() => {
        document.body.classList.remove('nmf-exporting');
        exporting = false;
      });
      return;
    }
  }
  function goToSlide(idx) {
    const slides = Array.from(document.querySelectorAll('.slide'));
    slides.forEach(s => s.classList.remove('on'));
    if (slides[idx]) slides[idx].classList.add('on');
  }
  async function saveToDiskAndReport() {
    flashStatus && flashStatus('Sauvegarde…', 'warn');
    const html = serializeCleanHtml();
    const file = 'public' + location.pathname; // → public/carousels/<...>.html
    try {
      const res = await fetch(`${BRIDGE_URL}/save-carousel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ file, html }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        edits = {};
        localStorage.removeItem(STORAGE_KEY);
        postToParent({ type: 'saved', bytes: data.bytes });
      } else {
        postToParent({ type: 'save-error', error: data.error || 'inconnue' });
      }
    } catch (err) {
      postToParent({ type: 'save-error', error: 'bridge offline' });
    }
  }
  function resetAllNoConfirm() {
    localStorage.removeItem(STORAGE_KEY);
    edits = {};
    location.reload();
  }

  function initPreviewMode() {
    const s = document.createElement('style');
    s.setAttribute('data-nmf-editor', 'true');
    s.textContent = `
body { background: var(--bg, #F5F0E6) !important; margin: 0 !important; padding: 0 !important;
       min-height: 100vh; display: flex; align-items: center; justify-content: center; overflow: hidden; }
.sc-wrap { cursor: default !important; box-shadow: none !important; border-radius: 0 !important; }
.nav, .ctr, .caption-block, #nmf-export-btn, #nmf-export-status { display: none !important; }
.slide { overflow: hidden !important; }
`;
    document.head.appendChild(s);
    // S'assure que la slide 1 est active
    const slides = document.querySelectorAll('.slide');
    slides.forEach((sl, i) => sl.classList.toggle('on', i === 0));
    // Restaure les éditions sauvegardées (font-size custom etc.)
    preprocessAllSlides();
    ensureIds();
    restoreEdits();
    // Auto-scale au viewport
    function recompute() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const scale = Math.min(w / 1080, h / 1350);
      document.documentElement.style.setProperty('--sc', String(scale));
    }
    recompute();
    window.addEventListener('resize', recompute);
  }

  // ── Init ──────────────────────────────────────────────────────────────
  function init() {
    if (PREVIEW_MODE) return initPreviewMode();
    if (DASHBOARD_MODE) return initDashboardMode();
    injectStyles();
    injectBar();
    injectInspector();
    preprocessAllSlides();
    ensureIds();
    restoreEdits();
    hookSlideChange();
    setupExportHook();
    setupMarquee();
    applyPersistedGridColor();
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', recomputeScale);
    setupInlineWheelZoom();
    recomputeScale();
    updateUndoRedoButtons();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
