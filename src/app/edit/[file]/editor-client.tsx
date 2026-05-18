'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft, ExternalLink, Save, Undo2, Redo2, RotateCcw, Send,
  AlignLeft, AlignCenter, AlignRight, AlignJustify,
  Bold, Italic, Underline, Minus, Plus, Wand2, Eraser, Sparkles,
  ChevronLeft, ChevronRight, X, Type, Search, Download,
  Image as ImageIcon, Copy as CopyIcon, Trash2, ArrowUp, ArrowDown,
  ChevronsUp, ChevronsDown, Droplet, Pipette,
} from 'lucide-react';
import { useNotifications } from '@/components/notification-center';

type FocusInfo = {
  id: string;
  label: string;
  isImage?: boolean;
  fontSize: number;
  fontWeight: number;
  lineHeight: number;
  letterSpacing: number;
  textAlign: string;
  color: string;
  zIndex: number;
};

type SelState = { bold: boolean; italic: boolean; underline: boolean };

const VIOLET = '#7B4FE0';
const VIOLET_LIGHT = '#9B7FEB';

const NMF_PALETTE: Array<{ name: string; value: string }> = [
  // Violets — la signature NMF
  { name: 'violet', value: VIOLET },
  { name: 'violet clair', value: VIOLET_LIGHT },
  { name: 'violet pastel', value: '#D7C9F4' },
  { name: 'indigo', value: '#4E3AB3' },
  { name: 'lavande', value: '#B5A0EA' },
  // Neutres
  { name: 'noir', value: '#1A1A1A' },
  { name: 'anthracite', value: '#3A3A3A' },
  { name: 'gris', value: '#6B6B6B' },
  { name: 'crème', value: '#F0EDE8' },
  { name: 'blanc', value: '#FFFFFF' },
  // Chauds
  { name: 'or', value: '#C9A24A' },
  { name: 'orange', value: '#D97706' },
  { name: 'pêche', value: '#F4B58E' },
  { name: 'rose pâle', value: '#F1C8D4' },
  { name: 'vieux rose', value: '#C77B92' },
  { name: 'bordeaux', value: '#7B2740' },
  { name: 'rouge', value: '#C73E5C' },
  // Froids
  { name: 'sauge', value: '#A5B8A0' },
  { name: 'vert', value: '#2A8C7E' },
  { name: 'bleu nuit', value: '#1E2A4A' },
];

type Gradient = { id: string; label: string; css: string; family: 'violet' | 'mixed' | 'mono' };
const GRADIENTS: Gradient[] = [
  // ─── 14 dégradés violets — la signature NMF ───
  { id: 'v-pure',       label: 'Violet pur',       css: 'linear-gradient(135deg, #7B4FE0 0%, #9B7FEB 100%)', family: 'violet' },
  { id: 'v-deep',       label: 'Violet profond',   css: 'linear-gradient(180deg, #7B4FE0 0%, #1A1A1A 100%)', family: 'violet' },
  { id: 'v-pink',       label: 'Violet → rose',    css: 'linear-gradient(135deg, #7B4FE0 0%, #F472B6 100%)', family: 'violet' },
  { id: 'v-gold',       label: 'Violet → or',      css: 'linear-gradient(90deg, #7B4FE0 0%, #C9A24A 100%)', family: 'violet' },
  { id: 'v-indigo',     label: 'Indigo → violet',  css: 'linear-gradient(45deg, #4E3AB3 0%, #9B7FEB 100%)', family: 'violet' },
  { id: 'v-aurora',     label: 'Aurora violet',    css: 'linear-gradient(135deg, #7B4FE0 0%, #F472B6 50%, #9B7FEB 100%)', family: 'violet' },
  { id: 'v-pastel',     label: 'Pastel violet',    css: 'linear-gradient(135deg, #D7C9F4 0%, #B5A0EA 100%)', family: 'violet' },
  { id: 'v-mystic',     label: 'Mystic',           css: 'linear-gradient(180deg, #4E3AB3 0%, #7B4FE0 50%, #1A1A1A 100%)', family: 'violet' },
  { id: 'v-neon',       label: 'Neon violet',      css: 'linear-gradient(90deg, #FF6BFF 0%, #7B4FE0 50%, #00D9FF 100%)', family: 'violet' },
  { id: 'v-royal',      label: 'Royal',            css: 'linear-gradient(135deg, #2A0F5C 0%, #7B4FE0 100%)', family: 'violet' },
  { id: 'v-iridescent', label: 'Iridescent',       css: 'linear-gradient(135deg, #B5A0EA 0%, #F1C8D4 33%, #C9A24A 66%, #7B4FE0 100%)', family: 'violet' },
  { id: 'v-grape',      label: 'Raisin',           css: 'linear-gradient(180deg, #7B2740 0%, #7B4FE0 100%)', family: 'violet' },
  { id: 'v-galaxie',    label: 'Galaxie',          css: 'radial-gradient(circle at 30% 30%, #9B7FEB 0%, #7B4FE0 35%, #1A1A1A 100%)', family: 'violet' },
  { id: 'v-lavender',   label: 'Lavande',          css: 'linear-gradient(135deg, #B5A0EA 0%, #7B4FE0 50%, #4E3AB3 100%)', family: 'violet' },

  // ─── 6 mixed (warm/cool/brand mix) ───
  { id: 'sunset',       label: 'Sunset',           css: 'linear-gradient(135deg, #D97706 0%, #C73E5C 50%, #7B2740 100%)', family: 'mixed' },
  { id: 'peach-rose',   label: 'Pêche rose',       css: 'linear-gradient(135deg, #F4B58E 0%, #F1C8D4 50%, #C77B92 100%)', family: 'mixed' },
  { id: 'creme-violet', label: 'Crème → violet',   css: 'linear-gradient(180deg, #F0EDE8 0%, #7B4FE0 100%)', family: 'mixed' },
  { id: 'forest',       label: 'Forêt',            css: 'linear-gradient(180deg, #2A8C7E 0%, #1E2A4A 100%)', family: 'mixed' },
  { id: 'ocean',        label: 'Océan',            css: 'linear-gradient(135deg, #1E2A4A 0%, #2A8C7E 100%)', family: 'mixed' },
  { id: 'gold-noir',    label: 'Or → noir',        css: 'linear-gradient(135deg, #C9A24A 0%, #1A1A1A 100%)', family: 'mixed' },

  // ─── 4 mono ───
  { id: 'mono-dark',    label: 'Mono sombre',      css: 'linear-gradient(180deg, #1A1A1A 0%, #6B6B6B 100%)', family: 'mono' },
  { id: 'mono-light',   label: 'Mono crème',       css: 'linear-gradient(180deg, #FFFFFF 0%, #F0EDE8 100%)', family: 'mono' },
  { id: 'mono-charbon', label: 'Charbon',          css: 'linear-gradient(180deg, #1A1A1A 0%, #3A3A3A 100%)', family: 'mono' },
  { id: 'mono-papier',  label: 'Papier',           css: 'linear-gradient(180deg, #F5F0E6 0%, #FFFFFF 100%)', family: 'mono' },
];

const GRADIENT_FAMILIES: Array<{ id: 'all' | 'violet' | 'mixed' | 'mono'; label: string }> = [
  { id: 'all',    label: 'Tous' },
  { id: 'violet', label: 'Violets' },
  { id: 'mixed',  label: 'Mixed' },
  { id: 'mono',   label: 'Mono' },
];

const SLIDE_BG_PRESETS: Array<{ label: string; value: string }> = [
  { label: 'Beige', value: '#F5F0E6' },
  { label: 'Crème', value: '#FAF7F2' },
  { label: 'Violet pâle', value: '#EDE8F8' },
  { label: 'Sombre', value: '#1A1A1A' },
  { label: 'Noir', value: '#0E0E0E' },
];

const SLIDE_GRADIENT_PRESETS: Array<{ label: string; value: string }> = [
  { label: 'Beige → violet pâle',  value: 'linear-gradient(145deg,#F5F0E6 0%,#FAF7F2 45%,#EDE8F8 100%)' },
  { label: 'Crème → violet pâle',  value: 'linear-gradient(140deg,#FAF7F2 0%,#F5F0E6 40%,#EDE8F8 100%)' },
  { label: 'Violet → mauve',       value: 'linear-gradient(155deg,#FAF7F2 0%,#EDE8F8 50%,#D9CAF5 100%)' },
  { label: 'Violet diagonal',      value: 'linear-gradient(135deg,#EDE8F8 0%,#FAF7F2 60%,#F0E8F5 100%)' },
  { label: 'Sombre violet',        value: 'linear-gradient(160deg,#0F0F18 0%,#1A1A1A 55%,#1F1530 100%)' },
  { label: 'Sombre profond',       value: 'linear-gradient(140deg,#0E0E0E 0%,#1A1A1A 100%)' },
];

// Couleur des carreaux du quadrillage Style 2 (papier-marker).
// Les opacités .22 / .32 sont auto-calculées côté éditeur — ici on ne déclare que les hex.
const GRID_COLOR_PRESETS: Array<{ label: string; value: string }> = [
  { label: 'Bleuté (défaut cahier)', value: '#50648C' },
  { label: 'Gris classique',         value: '#808080' },
  { label: 'Violet NMF clair',       value: '#9B7FEB' },
  { label: 'Violet NMF',             value: '#7B4FE0' },
  { label: 'Vert sauge',             value: '#7A9E7E' },
  { label: 'Rouge sang',             value: '#C84444' },
  { label: 'Beige foncé',            value: '#A89880' },
  { label: 'Noir subtil',            value: '#1A1A1A' },
];

function normalizeBg(s: string) {
  return (s || '').replace(/\s+/g, '').toLowerCase();
}

type FontCat = 'serif' | 'sans' | 'display' | 'script' | 'mono';
const FONT_CATALOG: Array<{ f: string; cat: FontCat; local?: boolean }> = [
  // Premium éditorial Instagram (local — commerciales, fallback système si pas installées)
  { f: 'Thrums Serif',     cat: 'serif', local: true },
  { f: 'Canela',           cat: 'serif', local: true },
  { f: 'Didot',            cat: 'serif', local: true },
  { f: 'PP Editorial New', cat: 'serif', local: true },
  // Serif éditorial (Google Fonts gratuits — équivalents premium)
  { f: 'Cormorant Garamond', cat: 'serif' },
  { f: 'Playfair Display', cat: 'serif' },
  { f: 'EB Garamond', cat: 'serif' },
  { f: 'DM Serif Display', cat: 'serif' },
  { f: 'Libre Bodoni', cat: 'serif' },
  { f: 'Bodoni Moda', cat: 'serif' },
  { f: 'Italiana', cat: 'serif' },         // alternative gratuite à Didot
  { f: 'Marcellus', cat: 'serif' },        // alternative gratuite à Didot/Cinzel
  { f: 'Cardo', cat: 'serif' },            // alternative à Garamond
  { f: 'Yeseva One', cat: 'serif' },       // display serif Italiana-like
  { f: 'Fraunces', cat: 'serif' },         // alternative à PP Editorial New
  { f: 'Lora', cat: 'serif' },
  { f: 'Spectral', cat: 'serif' },
  { f: 'Crimson Pro', cat: 'serif' },
  { f: 'Merriweather', cat: 'serif' },
  // Sans-serif modernes
  { f: 'DM Sans', cat: 'sans' },
  { f: 'Inter', cat: 'sans' },
  { f: 'Manrope', cat: 'sans' },
  { f: 'Plus Jakarta Sans', cat: 'sans' },
  { f: 'Outfit', cat: 'sans' },
  { f: 'Space Grotesk', cat: 'sans' },
  { f: 'Sora', cat: 'sans' },
  { f: 'Albert Sans', cat: 'sans' },
  { f: 'Be Vietnam Pro', cat: 'sans' },
  { f: 'IBM Plex Sans', cat: 'sans' },
  { f: 'Familjen Grotesk', cat: 'sans' },
  // Display impactant
  { f: 'Anton', cat: 'display' },
  { f: 'Archivo Black', cat: 'display' },
  { f: 'Oswald', cat: 'display' },
  { f: 'Bebas Neue', cat: 'display' },
  { f: 'Big Shoulders Display', cat: 'display' },
  // Script / handwriting
  { f: 'Caveat', cat: 'script' },
  { f: 'Dancing Script', cat: 'script' },
  { f: 'Permanent Marker', cat: 'script' },
  { f: 'Sacramento', cat: 'script' },
  // Mono
  { f: 'JetBrains Mono', cat: 'mono' },
  { f: 'Space Mono', cat: 'mono' },
  { f: 'IBM Plex Mono', cat: 'mono' },
];

const FONT_CATS: Array<{ id: FontCat | 'all'; label: string }> = [
  { id: 'all', label: 'Toutes' },
  { id: 'serif', label: 'Serif' },
  { id: 'sans', label: 'Sans' },
  { id: 'display', label: 'Display' },
  { id: 'script', label: 'Script' },
  { id: 'mono', label: 'Mono' },
];

// Presets de tailles rapides — ratio édito NMF
const QUICK_SIZES: Array<{ label: string; size: number }> = [
  { label: 'XS', size: 14 },
  { label: 'S',  size: 20 },
  { label: 'M',  size: 28 },
  { label: 'L',  size: 48 },
  { label: 'XL', size: 72 },
  { label: '2XL', size: 96 },
  { label: '3XL', size: 128 },
];

// Combos typo signatures NMF — applique font + size + color + lh d'un coup
type TypoPreset = {
  id: string;
  label: string;
  hint: string;
  font: string;
  size: number;
  lineHeight: number;
  letterSpacing: number;
  weight: 400 | 500 | 600 | 700;
  italic?: boolean;
  color?: string;
};
const TYPO_PRESETS: TypoPreset[] = [
  { id: 'cover',    label: 'Titre Cover',   hint: '120 · bold',  font: 'Cormorant Garamond', size: 120, lineHeight: 1.02, letterSpacing: -2, weight: 700 },
  { id: 'slide',    label: 'Titre Slide',   hint: '90 · bold',   font: 'Cormorant Garamond', size: 90,  lineHeight: 1.05, letterSpacing: -1, weight: 700 },
  { id: 'subtitle', label: 'Sous-titre',    hint: '32 · regular',font: 'Cormorant Garamond', size: 32,  lineHeight: 1.3,  letterSpacing: 0,  weight: 400, italic: true, color: VIOLET },
  { id: 'body',     label: 'Body',          hint: '26 · sans',   font: 'DM Sans',            size: 26,  lineHeight: 1.65, letterSpacing: 0,  weight: 400 },
  { id: 'envrai',   label: 'EN VRAI quote', hint: '22 · italic', font: 'Cormorant Garamond', size: 22,  lineHeight: 1.6,  letterSpacing: 0,  weight: 400, italic: true },
  { id: 'label',    label: 'Cat label',     hint: '13 · upper',  font: 'DM Sans',            size: 13,  lineHeight: 1.2,  letterSpacing: 3,  weight: 500, color: VIOLET },
  { id: 'stat',     label: 'Stat chiffre',  hint: '54 · italic', font: 'Cormorant Garamond', size: 54,  lineHeight: 1,    letterSpacing: 0,  weight: 700, italic: true, color: VIOLET },
  { id: 'footer',   label: 'Footer meta',   hint: '12 · upper',  font: 'DM Sans',            size: 12,  lineHeight: 1.4,  letterSpacing: 2,  weight: 400 },
];

const BRIDGE_URL = process.env.NEXT_PUBLIC_BRIDGE_URL || 'http://localhost:3738';

function hexToLower(rgbOrHex: string) {
  if (!rgbOrHex) return '';
  if (rgbOrHex.startsWith('#')) return rgbOrHex.toLowerCase();
  const m = rgbOrHex.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (!m) return rgbOrHex.toLowerCase();
  return '#' + [m[1], m[2], m[3]].map(n => parseInt(n, 10).toString(16).padStart(2, '0')).join('').toLowerCase();
}

export function EditorClient({ file, title }: { file: string; title: string }) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [ready, setReady] = useState(false);
  const [focus, setFocus] = useState<FocusInfo | null>(null);
  const [selState, setSelState] = useState<SelState>({ bold: false, italic: false, underline: false });
  const [slideIdx, setSlideIdx] = useState(0);
  const [totalSlides, setTotalSlides] = useState(0);
  const [slideBg, setSlideBg] = useState('');
  const [gridColor, setGridColor] = useState<string>(''); // hex courant du quadrillage Style 2
  const [exportQuality, setExportQuality] = useState<1 | 2 | 3>(2);
  const [status, setStatus] = useState<{ type: 'ok' | 'warn' | 'err' | 'idle'; msg: string }>({ type: 'idle', msg: '' });
  const [chatInput, setChatInput] = useState('');
  const [chatSending, setChatSending] = useState(false);
  const [multiCount, setMultiCount] = useState(0);
  const [fontFilter, setFontFilter] = useState('');
  const [fontCat, setFontCat] = useState<FontCat | 'all'>('all');
  const [bubble, setBubble] = useState<{ x: number; y: number } | null>(null);
  const [shadow, setShadow] = useState({ x: 0, y: 4, blur: 12, color: 'rgba(0,0,0,0.25)' });
  const [gradFamily, setGradFamily] = useState<'all' | 'violet' | 'mixed' | 'mono'>('all');
  const [panelWidth, setPanelWidth] = useState(420);
  const [isResizing, setIsResizing] = useState(false);
  const { events } = useNotifications();
  const lastDoneRef = useRef<string>('');

  const send = useCallback((cmd: string, value?: unknown) => {
    iframeRef.current?.contentWindow?.postMessage({ source: 'nmf-dashboard', cmd, value }, '*');
  }, []);

  const uploadImage = useCallback(async (file: File) => {
    if (file.size > 8 * 1024 * 1024) {
      setStatus({ type: 'err', msg: 'Image > 8 MB' });
      return;
    }
    setStatus({ type: 'warn', msg: 'Upload…' });
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = reader.result as string;
      try {
        const res = await fetch(`${BRIDGE_URL}/upload-image`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: file.name, dataUrl }),
        });
        const data = await res.json();
        if (res.ok && data.ok) {
          send('insertImage', data.url);
          setStatus({ type: 'ok', msg: `✓ image insérée (${(data.bytes / 1024).toFixed(1)} KB)` });
        } else {
          setStatus({ type: 'err', msg: data.error || 'Erreur upload' });
        }
      } catch {
        setStatus({ type: 'err', msg: 'Bridge offline' });
      }
    };
    reader.readAsDataURL(file);
  }, []);

  const triggerImagePicker = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const applyTypoPreset = useCallback((p: TypoPreset) => {
    const styles: Record<string, string> = {
      fontFamily: `'${p.font}', 'Cormorant Garamond', 'DM Sans', system-ui, sans-serif`,
      fontSize: `${p.size}px`,
      lineHeight: String(p.lineHeight),
      letterSpacing: p.letterSpacing ? `${p.letterSpacing}px` : '',
      fontWeight: String(p.weight),
      fontStyle: p.italic ? 'italic' : 'normal',
    };
    if (p.color) styles.color = p.color;
    send('applyStyles', styles);
  }, [send]);

  // Listen for messages from the iframe
  useEffect(() => {
    const handler = (e: MessageEvent) => {
      const m = e.data;
      if (!m || m.source !== 'nmf-carousel') return;
      if (m.type === 'ready') {
        setReady(true);
        setTotalSlides(m.total || 0);
        if (m.gridColor) setGridColor(hexToLower(m.gridColor));
        if ([1, 2, 3].includes(m.exportQuality)) setExportQuality(m.exportQuality);
      }
      if (m.type === 'grid-color-changed') {
        setGridColor(hexToLower(m.color || ''));
      }
      if (m.type === 'export-quality-changed') {
        if ([1, 2, 3].includes(m.quality)) setExportQuality(m.quality);
      }
      if (m.type === 'focus') { setFocus(m.el); setMultiCount(0); }
      if (m.type === 'multi-focus') { setMultiCount(m.count); }
      if (m.type === 'no-focus') { setFocus(null); setMultiCount(0); }
      if (m.type === 'selection-state') setSelState(m.states);
      if (m.type === 'selection-rect') {
        const ifr = iframeRef.current?.getBoundingClientRect();
        if (!ifr) return;
        setBubble({
          x: ifr.left + m.rect.x + m.rect.width / 2,
          y: ifr.top + m.rect.y - 8,
        });
      }
      if (m.type === 'selection-empty' || m.type === 'no-focus') setBubble(null);
      if (m.type === 'slide-change') {
        setSlideIdx(m.idx);
        setSlideBg(hexToLower(m.bg || ''));
        if (m.total) setTotalSlides(m.total);
      }
      if (m.type === 'saved') setStatus({ type: 'ok', msg: `✓ ${(m.bytes / 1024).toFixed(1)} KB sauvés` });
      if (m.type === 'save-error') setStatus({ type: 'err', msg: m.error });
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, []);

  // Auto-clear status after 2.4s
  useEffect(() => {
    if (status.type === 'idle') return;
    const t = setTimeout(() => setStatus({ type: 'idle', msg: '' }), 2400);
    return () => clearTimeout(t);
  }, [status]);

  // When a done event for this file lands, reload iframe
  useEffect(() => {
    const last = events[events.length - 1];
    if (!last || last.replay || last.type !== 'done') return;
    if (last.id === lastDoneRef.current) return;
    if (last.file && last.file.includes(file)) {
      lastDoneRef.current = last.id;
      setStatus({ type: 'ok', msg: '✓ Claude a appliqué — reload…' });
      const iframe = iframeRef.current;
      if (iframe) {
        iframe.src = iframe.src; // force reload
      }
    }
  }, [events, file]);

  // Keyboard shortcuts at dashboard level (Ctrl+S, Ctrl+Z/Y)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const ctrl = e.ctrlKey || e.metaKey;
      if (!ctrl) return;
      const k = e.key.toLowerCase();
      if (k === 's') { e.preventDefault(); send('saveDisk'); return; }
      if (k === 'z' && !e.shiftKey) { e.preventDefault(); send('undo'); return; }
      if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); send('redo'); return; }
      if (k === 'd') { e.preventDefault(); send('duplicateElement'); return; }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [send]);

  const askClaude = useCallback(async () => {
    if (!chatInput.trim()) return;
    setChatSending(true);
    const prompt = [
      `[ÉDITION CAROUSEL via dashboard]`,
      ``,
      `Fichier : public/carousels/${file}`,
      `Slide active : ${slideIdx + 1} / ${totalSlides}`,
      ``,
      `Demande de l'utilisateur :`,
      chatInput.trim(),
      ``,
      `Procédure :`,
      `1. Lis le fichier HTML existant avec le tool Read`,
      `2. Applique les modifications demandées avec le tool Edit (ou Write si refonte complète)`,
      `3. Préserve la DA NMF (palette violet #7B4FE0, Cormorant Garamond, structure NMF)`,
      `4. Ping POST /done sur le bridge avec {postId:"edit-${file}",hook:"<résumé court>",file:"public/carousels/${file}",status:"done"}`,
    ].join('\n');
    try {
      await fetch(`${BRIDGE_URL}/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          postId: `edit-${file}`,
          hook: chatInput.trim().slice(0, 80),
          format: 'AI Edit',
        }),
      });
      setChatInput('');
      setStatus({ type: 'ok', msg: 'Envoyé — tape /next dans Claude Code' });
    } catch {
      setStatus({ type: 'err', msg: 'Bridge offline' });
    } finally {
      setChatSending(false);
    }
  }, [chatInput, file, slideIdx, totalSlides]);

  const focusActive = !!focus || multiCount > 0;
  const iframeSrc = useMemo(() => `/carousels/${file}?dashboard=1`, [file]);

  const filteredFonts = useMemo(() => {
    const q = fontFilter.trim().toLowerCase();
    return FONT_CATALOG.filter(f =>
      (fontCat === 'all' || f.cat === fontCat) &&
      (!q || f.f.toLowerCase().includes(q))
    );
  }, [fontFilter, fontCat]);

  // Restaure la largeur du panneau depuis localStorage
  useEffect(() => {
    const saved = localStorage.getItem('nmf:editor:panelWidth');
    if (saved) {
      const n = Number(saved);
      if (n >= 320 && n <= 900) setPanelWidth(n);
    }
  }, []);

  const startResize = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
    const startX = e.clientX;
    const startW = panelWidth;
    let currentW = startW;
    const onMove = (ev: MouseEvent) => {
      const dx = startX - ev.clientX;
      const maxW = Math.min(window.innerWidth - 360, 900);
      currentW = Math.max(320, Math.min(maxW, startW + dx));
      setPanelWidth(currentW);
    };
    const onUp = () => {
      setIsResizing(false);
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      try { localStorage.setItem('nmf:editor:panelWidth', String(currentW)); } catch {}
    };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  }, [panelWidth]);

  const resetPanelWidth = useCallback(() => {
    setPanelWidth(420);
    try { localStorage.setItem('nmf:editor:panelWidth', '420'); } catch {}
  }, []);

  // Préchargement du catalogue de polices Google (skip les locales/commerciales)
  useEffect(() => {
    const families = FONT_CATALOG
      .filter(f => !f.local)
      .map(f => encodeURIComponent(f.f).replace(/%20/g, '+') + ':wght@400;700')
      .join('&family=');
    if (!families) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = `https://fonts.googleapis.com/css2?family=${families}&display=swap`;
    link.setAttribute('data-nmf-font-catalog', '1');
    document.head.appendChild(link);
    return () => { link.remove(); };
  }, []);

  return (
    <div className="flex h-[calc(100vh-0px)] flex-col bg-[var(--color-nmf-creme)]">
      {/* Header */}
      <header className="flex items-center justify-between gap-4 border-b border-[#E8DFCF] bg-white px-5 py-3">
        <div className="flex items-center gap-4 min-w-0">
          <Link
            href="/galerie"
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-medium uppercase tracking-[0.15em] text-muted-foreground hover:bg-[var(--color-nmf-violet-bg)] hover:text-[var(--color-nmf-violet)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Galerie
          </Link>
          <div className="h-5 w-px bg-border" />
          <div className="min-w-0">
            <div className="text-[9px] font-semibold uppercase tracking-[0.22em] text-[var(--color-nmf-violet)]">Éditeur — {totalSlides} slides</div>
            <h1 className="truncate font-display text-base font-bold tracking-tight md:text-lg">{title}</h1>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {status.msg && (
            <span
              className={
                'rounded-full px-3 py-1 text-[10px] font-medium uppercase tracking-[0.15em] ' +
                (status.type === 'ok' ? 'bg-[var(--color-phase-autorite)]/12 text-[var(--color-phase-autorite)]' :
                 status.type === 'err' ? 'bg-[var(--color-phase-conversion)]/12 text-[var(--color-phase-conversion)]' :
                 'bg-[var(--color-pillar-education)]/12 text-[var(--color-pillar-education)]')
              }
            >
              {status.msg}
            </span>
          )}
          <a
            href={`/carousels/${file}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-[11px] font-medium uppercase tracking-[0.15em] text-foreground hover:bg-muted"
          >
            Viewer <ExternalLink className="h-3 w-3" />
          </a>
          <ExportMenu
            totalSlides={totalSlides}
            currentSlide={slideIdx}
            quality={exportQuality}
            onSetQuality={q => { setExportQuality(q); send('setExportQuality', q); }}
            onExportAll={() => send('exportPng')}
            onExportCurrent={() => send('exportPng', 'current')}
            onExportPick={indices => send('exportPng', indices)}
          />
          <button
            onMouseDown={e => e.preventDefault()}
            onClick={() => send('saveDisk')}
            className="inline-flex items-center gap-1.5 rounded-md bg-[var(--color-nmf-violet)] px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.15em] text-white hover:bg-[var(--color-nmf-violet)]/90"
          >
            <Save className="h-3.5 w-3.5" /> Sauver disque
          </button>
        </div>
      </header>

      {/* Split body */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left : iframe preview + thumbnails strip */}
        <div className="relative flex flex-1 flex-col overflow-hidden bg-[#EBE3D4]">
          {/* Thumbnails strip — clickable mini-slides en haut */}
          {totalSlides > 1 && (
            <div className="z-10 flex shrink-0 items-center gap-2 overflow-x-auto border-b border-[#D9CFB8] bg-white/70 px-4 py-2.5 backdrop-blur">
              <span className="shrink-0 text-[9px] font-semibold uppercase tracking-[0.2em] text-[var(--color-nmf-violet)]">Slides</span>
              {Array.from({ length: totalSlides }).map((_, i) => {
                const active = i === slideIdx;
                return (
                  <button
                    key={i}
                    onClick={() => send('goToSlide', i)}
                    className={
                      'group relative shrink-0 overflow-hidden rounded-md border transition-all ' +
                      (active
                        ? 'border-[var(--color-nmf-violet)] shadow-[0_0_0_2px_rgba(123,79,224,0.25)]'
                        : 'border-border hover:border-[var(--color-nmf-violet)]/50 hover:-translate-y-0.5')
                    }
                    style={{ width: 56, height: 70 }}
                    aria-label={`Slide ${i + 1}`}
                    title={`Slide ${i + 1}`}
                  >
                    {/* Mini-représentation : numéro + barre couleur */}
                    <div className="flex h-full w-full flex-col items-center justify-center bg-[var(--color-nmf-beige)]">
                      <span className="font-display text-2xl font-bold italic" style={{ color: active ? 'var(--color-nmf-violet)' : 'rgba(123,79,224,0.4)' }}>
                        {i + 1}
                      </span>
                      <span className="mt-0.5 text-[8px] font-mono uppercase tracking-[0.15em] text-muted-foreground">
                        slide
                      </span>
                    </div>
                    {active && (
                      <span className="absolute inset-x-1 bottom-1 h-0.5 rounded-full bg-[var(--color-nmf-violet)]" />
                    )}
                  </button>
                );
              })}
              <div className="flex-1" />
              <span className="shrink-0 font-mono text-[10px] tabular-nums text-muted-foreground">
                {slideIdx + 1} / {totalSlides}
              </span>
            </div>
          )}

          <div className="relative flex flex-1 items-center justify-center overflow-hidden">
            {!ready && (
              <div className="absolute inset-0 flex items-center justify-center text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
                Chargement du carousel…
              </div>
            )}
            <iframe
              ref={iframeRef}
              src={iframeSrc}
              className="h-full w-full border-0"
              title={title}
              style={{ pointerEvents: isResizing ? 'none' : 'auto' }}
            />

            {/* Bottom slide nav (mini, complète le strip du haut) */}
            {totalSlides > 1 && (
              <div className="absolute bottom-5 left-1/2 -translate-x-1/2 flex items-center gap-1 rounded-full border border-[#D9CFB8] bg-white/95 px-2 py-1.5 shadow-sm backdrop-blur">
                <button
                  onClick={() => send('goToSlide', Math.max(0, slideIdx - 1))}
                  className="rounded-full p-1 hover:bg-muted"
                  aria-label="Slide précédente"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => send('goToSlide', Math.min(totalSlides - 1, slideIdx + 1))}
                  className="rounded-full p-1 hover:bg-muted"
                  aria-label="Slide suivante"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Splitter draggable */}
        <div
          onMouseDown={startResize}
          onDoubleClick={resetPanelWidth}
          className={
            'group relative shrink-0 cursor-col-resize select-none border-l border-[#E8DFCF] bg-[#E8DFCF]/40 transition-colors ' +
            (isResizing ? 'bg-[var(--color-nmf-violet)]' : 'hover:bg-[var(--color-nmf-violet)]/40')
          }
          style={{ width: 5 }}
          title="Glisse pour redimensionner · double-clic pour reset"
        >
          {/* Indicateur visuel — points centrés à la Figma */}
          <div
            className={
              'pointer-events-none absolute left-1/2 top-1/2 flex h-12 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center gap-0.5 rounded-md border bg-white px-1 shadow-sm transition-opacity ' +
              (isResizing ? 'border-[var(--color-nmf-violet)] opacity-100' : 'border-border opacity-0 group-hover:opacity-100')
            }
          >
            <span className="h-0.5 w-0.5 rounded-full bg-muted-foreground" />
            <span className="h-0.5 w-0.5 rounded-full bg-muted-foreground" />
            <span className="h-0.5 w-0.5 rounded-full bg-muted-foreground" />
            <span className="h-0.5 w-0.5 rounded-full bg-muted-foreground" />
          </div>
        </div>

        {/* Right : editor panel */}
        <aside
          className="flex shrink-0 flex-col overflow-y-auto bg-white"
          style={{ width: panelWidth }}
        >
          {/* Quick actions */}
          <div className="flex items-center gap-2 border-b border-[#F1E9D7] px-5 py-3">
            <button onClick={() => send('undo')} className="inline-flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-xs hover:bg-muted" title="Ctrl+Z">
              <Undo2 className="h-3.5 w-3.5" /> Annuler
            </button>
            <button onClick={() => send('redo')} className="inline-flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-xs hover:bg-muted" title="Ctrl+Y">
              <Redo2 className="h-3.5 w-3.5" /> Refaire
            </button>
            <div className="flex-1" />
            <button
              onClick={() => {
                if (confirm('Effacer les modifs locales ?')) send('resetAll');
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--color-pillar-education)]/40 bg-[var(--color-pillar-education)]/8 px-2.5 py-1.5 text-xs text-[var(--color-pillar-education)] hover:bg-[var(--color-pillar-education)]/15"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          </div>

          {/* Focus inspector */}
          <Section title="Inspecteur — sélection">
            <div className="flex items-center gap-2">
              <div
                className={
                  'flex-1 rounded-md px-3 py-2 text-[11px] font-medium ' +
                  (multiCount > 1
                    ? 'bg-[var(--color-nmf-violet)] text-white'
                    : 'bg-[var(--color-nmf-violet-bg)]/40 text-[var(--color-nmf-violet)]')
                }
              >
                {multiCount > 1
                  ? `→ ${multiCount} éléments sélectionnés`
                  : focus
                    ? `→ ${focus.label}`
                    : '— rien de sélectionné'}
              </div>
              {multiCount > 1 && (
                <button
                  onClick={() => send('clearMultiSelect')}
                  className="inline-flex items-center gap-1 rounded-md border border-border bg-white px-2 py-2 text-[10px] hover:bg-muted"
                  title="Désélectionner tout"
                >
                  <X className="h-3 w-3" /> Tout
                </button>
              )}
            </div>

            {/* Actions élément — duplicate / delete / z-index */}
            {focusActive && (
              <div className="mt-2 flex flex-wrap items-center gap-1">
                <button
                  onMouseDown={e => e.preventDefault()}
                  onClick={() => send('duplicateElement')}
                  className="inline-flex items-center gap-1 rounded-md border border-border bg-white px-2 py-1.5 text-[10px] font-medium hover:border-[var(--color-nmf-violet)] hover:bg-[var(--color-nmf-violet-bg)]/40"
                  title="Dupliquer · Ctrl+D"
                >
                  <CopyIcon className="h-3 w-3" /> Dupliquer
                </button>
                <button
                  onMouseDown={e => e.preventDefault()}
                  onClick={() => send('deleteElement')}
                  className="inline-flex items-center gap-1 rounded-md border border-[var(--color-phase-conversion)]/30 bg-[var(--color-phase-conversion)]/8 px-2 py-1.5 text-[10px] font-medium text-[var(--color-phase-conversion)] hover:bg-[var(--color-phase-conversion)]/15"
                  title="Supprimer l'élément"
                >
                  <Trash2 className="h-3 w-3" /> Supprimer
                </button>
                <div className="ml-auto flex items-center gap-0.5">
                  <button
                    onMouseDown={e => e.preventDefault()}
                    onClick={() => send('sendToBack')}
                    className="grid h-7 w-7 place-items-center rounded border border-border bg-white hover:bg-muted"
                    title="Tout derrière"
                  >
                    <ChevronsDown className="h-3 w-3" />
                  </button>
                  <button
                    onMouseDown={e => e.preventDefault()}
                    onClick={() => send('sendBackward')}
                    className="grid h-7 w-7 place-items-center rounded border border-border bg-white hover:bg-muted"
                    title="Reculer"
                  >
                    <ArrowDown className="h-3 w-3" />
                  </button>
                  <button
                    onMouseDown={e => e.preventDefault()}
                    onClick={() => send('bringForward')}
                    className="grid h-7 w-7 place-items-center rounded border border-border bg-white hover:bg-muted"
                    title="Avancer"
                  >
                    <ArrowUp className="h-3 w-3" />
                  </button>
                  <button
                    onMouseDown={e => e.preventDefault()}
                    onClick={() => send('bringToFront')}
                    className="grid h-7 w-7 place-items-center rounded border border-border bg-white hover:bg-muted"
                    title="Tout devant"
                  >
                    <ChevronsUp className="h-3 w-3" />
                  </button>
                </div>
              </div>
            )}

            {/* Guide permanent — sélection multiple */}
            <div className="mt-3 rounded-md border border-[var(--color-nmf-violet)]/30 bg-[var(--color-nmf-violet-bg)]/30 p-2.5">
              <div className="mb-1.5 flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.18em] text-[var(--color-nmf-violet)]">
                <Sparkles className="h-3 w-3" /> Sélection multiple
              </div>
              <ul className="space-y-1 text-[10.5px] leading-snug text-foreground/80">
                <li className="flex items-start gap-1.5">
                  <span className="mt-0.5 inline-block rounded bg-white px-1.5 py-0.5 font-mono text-[9px] font-semibold text-[var(--color-nmf-violet)]">drag</span>
                  <span>Glisse dans le vide → rectangle violet, tout ce qu'il touche est sélectionné</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="mt-0.5 inline-block rounded bg-white px-1.5 py-0.5 font-mono text-[9px] font-semibold text-[var(--color-nmf-violet)]">⇧+clic</span>
                  <span>Ajoute un texte à la sélection</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="mt-0.5 inline-block rounded bg-white px-1.5 py-0.5 font-mono text-[9px] font-semibold text-[var(--color-nmf-violet)]">⌃+clic</span>
                  <span>Toggle (ajoute ou retire de la sélection)</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="mt-0.5 inline-block rounded bg-white px-1.5 py-0.5 font-mono text-[9px] font-semibold text-[var(--color-nmf-violet)]">clic vide</span>
                  <span>Désélectionne tout</span>
                </li>
              </ul>
            </div>
          </Section>

          <Section title="Police" muted={!focusActive}>
            <div className="mb-2 flex flex-wrap gap-1">
              {FONT_CATS.map(c => (
                <button
                  key={c.id}
                  onClick={() => setFontCat(c.id)}
                  className={
                    'rounded-full px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.1em] transition ' +
                    (fontCat === c.id
                      ? 'bg-[var(--color-nmf-violet)] text-white'
                      : 'bg-muted text-muted-foreground hover:bg-[var(--color-nmf-violet)]/15 hover:text-[var(--color-nmf-violet)]')
                  }
                >
                  {c.label}
                </button>
              ))}
            </div>
            <div className="relative mb-2">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                value={fontFilter}
                onChange={e => setFontFilter(e.target.value)}
                placeholder="Rechercher une police…"
                className="w-full rounded-md border border-border bg-white py-1.5 pl-8 pr-2 text-xs focus:border-[var(--color-nmf-violet)] focus:outline-none focus:ring-1 focus:ring-[var(--color-nmf-violet)]"
              />
            </div>
            <div className="max-h-72 overflow-y-auto rounded-md border border-border bg-[var(--color-nmf-creme)]">
              {filteredFonts.length === 0 ? (
                <div className="px-3 py-4 text-center text-[11px] text-muted-foreground">
                  Aucune police trouvée
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-px bg-[#EEE6D2]">
                  {filteredFonts.map(f => (
                    <button
                      key={f.f}
                      onMouseDown={e => e.preventDefault()}
                      onClick={() => send('setFontFamily', f.f)}
                      disabled={!focusActive}
                      className="group flex items-center justify-between bg-white px-3 py-2.5 text-left hover:bg-[var(--color-nmf-violet-bg)]/50 disabled:cursor-not-allowed disabled:opacity-40"
                      title={f.local ? `${f.f} — police locale/commerciale, nécessite installation système` : `Appliquer ${f.f}`}
                    >
                      <span
                        className="truncate text-base leading-tight"
                        style={{ fontFamily: `'${f.f}', system-ui` }}
                      >
                        {f.f}
                      </span>
                      <span className="ml-2 flex shrink-0 items-center gap-1.5">
                        {f.local && (
                          <span className="rounded bg-[var(--color-pillar-education)]/15 px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-[0.15em] text-[var(--color-pillar-education)]">
                            Local
                          </span>
                        )}
                        <span className="text-[9px] font-medium uppercase tracking-[0.18em] text-muted-foreground group-hover:text-[var(--color-nmf-violet)]">
                          {f.cat}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <p className="mt-2 text-[10px] text-muted-foreground">
              {FONT_CATALOG.length} polices Google Fonts · chargées à la volée
            </p>
          </Section>

          <Section title="Insérer un visuel">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={e => {
                const file = e.target.files?.[0];
                if (file) uploadImage(file);
                e.target.value = '';
              }}
            />
            <button
              onMouseDown={e => e.preventDefault()}
              onClick={triggerImagePicker}
              className="flex w-full items-center justify-center gap-2 rounded-md border-2 border-dashed border-[var(--color-nmf-violet)]/40 bg-[var(--color-nmf-violet-bg)]/20 py-4 text-[12px] font-medium text-[var(--color-nmf-violet)] transition hover:border-[var(--color-nmf-violet)] hover:bg-[var(--color-nmf-violet-bg)]/40"
            >
              <ImageIcon className="h-4 w-4" />
              Choisir une image
            </button>
            <p className="mt-2 text-[10px] text-muted-foreground">
              PNG/JPG/WEBP/SVG · max 8 MB · insérée au centre de la slide active, redimensionnable et déplaçable comme un texte
            </p>
          </Section>

          <Section title="Presets typo NMF (combo direct)" muted={!focusActive}>
            <div className="grid grid-cols-2 gap-1.5">
              {TYPO_PRESETS.map(p => (
                <button
                  key={p.id}
                  disabled={!focusActive}
                  onMouseDown={e => e.preventDefault()}
                  onClick={() => applyTypoPreset(p)}
                  className="group flex flex-col items-start rounded-md border border-border bg-white px-2.5 py-1.5 text-left transition hover:border-[var(--color-nmf-violet)] hover:bg-[var(--color-nmf-violet-bg)]/40 disabled:cursor-not-allowed disabled:opacity-40"
                  title={`${p.font} · ${p.size}px · ${p.italic ? 'italic ' : ''}weight ${p.weight}`}
                >
                  <span
                    className="text-[14px] leading-tight"
                    style={{
                      fontFamily: `'${p.font}', system-ui`,
                      fontWeight: p.weight,
                      fontStyle: p.italic ? 'italic' : 'normal',
                      color: p.color || 'inherit',
                    }}
                  >
                    {p.label}
                  </span>
                  <span className="mt-0.5 text-[9px] font-mono uppercase tracking-[0.1em] text-muted-foreground group-hover:text-[var(--color-nmf-violet)]">
                    {p.hint}
                  </span>
                </button>
              ))}
            </div>
            <p className="mt-2 text-[10px] text-muted-foreground">
              Applique font + taille + line-height + couleur d'un clic. Marche aussi sur multi-sélection.
            </p>
          </Section>

          <Section title="Taille du texte" muted={!focusActive}>
            <SliderRow
              min={10}
              max={260}
              step={1}
              value={focus?.fontSize ?? 90}
              displaySuffix="px"
              onInput={v => send('setFontSize', v)}
              disabled={!focusActive}
              steppers={[
                { icon: <Minus className="h-3 w-3" />, onClick: () => send('bumpFontSize', -2) },
                { icon: <Plus className="h-3 w-3" />, onClick: () => send('bumpFontSize', +2) },
              ]}
            />
            <div className="mt-2 flex flex-wrap gap-1">
              {QUICK_SIZES.map(s => {
                const active = focus?.fontSize === s.size;
                return (
                  <button
                    key={s.label}
                    disabled={!focusActive}
                    onMouseDown={e => e.preventDefault()}
                    onClick={() => send('setFontSize', s.size)}
                    className={
                      'rounded-md border px-2 py-1 text-[10px] font-mono font-medium uppercase tracking-[0.08em] transition ' +
                      (active
                        ? 'border-[var(--color-nmf-violet)] bg-[var(--color-nmf-violet)] text-white'
                        : 'border-border bg-white text-foreground hover:border-[var(--color-nmf-violet)]/60 hover:bg-[var(--color-nmf-violet-bg)]/40 disabled:opacity-40 disabled:cursor-not-allowed')
                    }
                    title={`${s.size}px`}
                  >
                    {s.label}
                  </button>
                );
              })}
            </div>
          </Section>

          <Section title="Graisse — finesse des lettres" muted={!focusActive}>
            <SliderRow
              min={100}
              max={900}
              step={100}
              value={focus?.fontWeight ?? 400}
              onInput={v => send('setFontWeight', v)}
              disabled={!focusActive}
            />
            <div className="mt-2 flex flex-wrap gap-1">
              {[
                { label: 'Thin', w: 100 },
                { label: 'Light', w: 300 },
                { label: 'Regular', w: 400 },
                { label: 'Medium', w: 500 },
                { label: 'SemiBold', w: 600 },
                { label: 'Bold', w: 700 },
                { label: 'Black', w: 900 },
              ].map(p => {
                const active = focus?.fontWeight === p.w;
                return (
                  <button
                    key={p.w}
                    disabled={!focusActive}
                    onMouseDown={e => e.preventDefault()}
                    onClick={() => send('setFontWeight', p.w)}
                    className={
                      'rounded-md border px-2 py-1 text-[10px] uppercase tracking-[0.08em] transition ' +
                      (active
                        ? 'border-[var(--color-nmf-violet)] bg-[var(--color-nmf-violet)] text-white'
                        : 'border-border bg-white text-foreground hover:border-[var(--color-nmf-violet)]/60 disabled:opacity-40 disabled:cursor-not-allowed')
                    }
                    style={{ fontWeight: p.w }}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
          </Section>

          <Section title="Hauteur de ligne" muted={!focusActive}>
            <SliderRow
              min={0.8}
              max={2.4}
              step={0.05}
              value={focus?.lineHeight ?? 1.1}
              decimals={2}
              onInput={v => send('setLineHeight', v)}
              disabled={!focusActive}
            />
          </Section>

          <Section title="Espacement des lettres" muted={!focusActive}>
            <SliderRow
              min={-6}
              max={20}
              step={0.5}
              value={focus?.letterSpacing ?? 0}
              displaySuffix="px"
              decimals={1}
              onInput={v => send('setTracking', v)}
              disabled={!focusActive}
            />
          </Section>

          <Section title="Alignement" muted={!focusActive}>
            <div className="grid grid-cols-4 gap-1">
              {[
                { v: 'left', icon: AlignLeft },
                { v: 'center', icon: AlignCenter },
                { v: 'right', icon: AlignRight },
                { v: 'justify', icon: AlignJustify },
              ].map(({ v, icon: Icon }) => {
                const active = focus?.textAlign === v;
                return (
                  <button
                    key={v}
                    disabled={!focusActive}
                    onMouseDown={e => e.preventDefault()}
                    onClick={() => send('setAlign', v)}
                    className={
                      'flex items-center justify-center rounded-md border py-1.5 transition-all ' +
                      (active
                        ? 'border-[var(--color-nmf-violet)] bg-[var(--color-nmf-violet)] text-white'
                        : 'border-border bg-white hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed')
                    }
                  >
                    <Icon className="h-4 w-4" />
                  </button>
                );
              })}
            </div>
          </Section>

          <Section title="Style sur la sélection">
            <div className="flex flex-wrap gap-1">
              <StyleBtn active={selState.bold} onClick={() => send('toggleBold')} title="Ctrl+B"><Bold className="h-4 w-4" /></StyleBtn>
              <StyleBtn active={selState.italic} onClick={() => send('toggleItalic')} title="Ctrl+I"><Italic className="h-4 w-4" /></StyleBtn>
              <StyleBtn active={selState.underline} onClick={() => send('toggleUnderline')} title="Souligné"><Underline className="h-4 w-4" /></StyleBtn>
              <StyleBtn onClick={() => send('wrapItalicViolet')} title="Italic violet · Ctrl+Shift+V"><Wand2 className="h-4 w-4 text-[var(--color-nmf-violet)]" /> <span className="text-[var(--color-nmf-violet)]">Italic Violet</span></StyleBtn>
              <StyleBtn onClick={() => send('stripInlineStyles')} title="Retire styles inline"><Eraser className="h-4 w-4" /></StyleBtn>
            </div>
            <p className="mt-2 text-[10px] text-muted-foreground">Sélectionne d'abord du texte dans le carousel. B/I/U peuvent aussi s'appliquer à toute une zone si rien n'est sélectionné.</p>
          </Section>

          <Section title="Ombre du texte" muted={!focusActive}>
            <div className="grid grid-cols-3 gap-1">
              {[
                { label: 'Sans', x: 0, y: 0, blur: 0, color: 'rgba(0,0,0,0)' },
                { label: 'Subtile', x: 0, y: 2, blur: 6, color: 'rgba(0,0,0,0.15)' },
                { label: 'Douce', x: 0, y: 4, blur: 14, color: 'rgba(0,0,0,0.25)' },
                { label: 'Drama', x: 0, y: 8, blur: 28, color: 'rgba(0,0,0,0.45)' },
                { label: 'Glow violet', x: 0, y: 0, blur: 18, color: 'rgba(123,79,224,0.5)' },
                { label: 'Outline', x: 1, y: 1, blur: 0, color: 'rgba(0,0,0,0.85)' },
              ].map(p => (
                <button
                  key={p.label}
                  disabled={!focusActive}
                  onMouseDown={e => e.preventDefault()}
                  onClick={() => {
                    setShadow({ x: p.x, y: p.y, blur: p.blur, color: p.color });
                    send('setTextShadow', p);
                  }}
                  className="rounded-md border border-border bg-white px-2 py-1.5 text-[10px] font-medium hover:border-[var(--color-nmf-violet)] disabled:opacity-40 disabled:cursor-not-allowed"
                  title={`${p.x}px ${p.y}px ${p.blur}px`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div className="mt-3 space-y-2">
              <div className="flex items-center gap-2">
                <label className="w-12 text-[10px] uppercase tracking-[0.15em] text-muted-foreground">Y</label>
                <SliderRow min={-30} max={30} step={1} value={shadow.y} displaySuffix="px"
                  onInput={v => { const s = { ...shadow, y: v }; setShadow(s); send('setTextShadow', s); }}
                  disabled={!focusActive} />
              </div>
              <div className="flex items-center gap-2">
                <label className="w-12 text-[10px] uppercase tracking-[0.15em] text-muted-foreground">Blur</label>
                <SliderRow min={0} max={60} step={1} value={shadow.blur} displaySuffix="px"
                  onInput={v => { const s = { ...shadow, blur: v }; setShadow(s); send('setTextShadow', s); }}
                  disabled={!focusActive} />
              </div>
            </div>
          </Section>

          <Section title="Couleur (sélection ou élément)" muted={!focusActive}>
            <div className="grid grid-cols-5 gap-1.5">
              {NMF_PALETTE.map(c => (
                <button
                  key={c.value}
                  title={`${c.name} (${c.value})`}
                  onMouseDown={e => e.preventDefault()}
                  onClick={() => send('applyColor', c.value)}
                  disabled={!focusActive}
                  className="h-8 w-full rounded-md border-2 border-border transition hover:scale-105 hover:border-[var(--color-nmf-violet)] disabled:cursor-not-allowed disabled:opacity-40"
                  style={{ background: c.value }}
                />
              ))}
            </div>
            <p className="mt-2 text-[10px] text-muted-foreground">
              {NMF_PALETTE.length} couleurs · violets en tête, puis neutres, chauds, froids
            </p>
            <CustomColorPickerRow
              disabled={!focusActive}
              onPick={hex => send('applyColor', hex)}
            />
          </Section>

          <Section title="Dégradés — texte en fondu" muted={!focusActive}>
            {/* Hint stratégique sur sélection partielle */}
            <div className="mb-2 rounded-md border border-[var(--color-nmf-violet)]/30 bg-[var(--color-nmf-violet-bg)]/30 px-2.5 py-2 text-[10px] leading-relaxed text-foreground/80">
              <strong className="text-[var(--color-nmf-violet)]">Astuce :</strong> sélectionne d'abord un mot ou des lettres dans le carousel (double-clic = un mot, triple-clic = ligne) puis clique un dégradé → il s'applique uniquement à la sélection. Sinon il s'applique sur l'élément entier.
            </div>

            {/* Filtres famille */}
            <div className="mb-2 flex flex-wrap gap-1">
              {GRADIENT_FAMILIES.map(f => (
                <button
                  key={f.id}
                  onClick={() => setGradFamily(f.id)}
                  className={
                    'rounded-full px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.1em] transition ' +
                    (gradFamily === f.id
                      ? 'bg-[var(--color-nmf-violet)] text-white'
                      : 'bg-muted text-muted-foreground hover:bg-[var(--color-nmf-violet)]/15 hover:text-[var(--color-nmf-violet)]')
                  }
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {GRADIENTS.filter(g => gradFamily === 'all' || g.family === gradFamily).map(g => (
                <button
                  key={g.id}
                  onMouseDown={e => e.preventDefault()}
                  onClick={() => send('applyGradient', g.css)}
                  disabled={!focusActive}
                  className="group relative h-14 overflow-hidden rounded-md border-2 border-border transition hover:scale-[1.02] hover:border-[var(--color-nmf-violet)] disabled:cursor-not-allowed disabled:opacity-40"
                  style={{ background: g.css }}
                  title={`${g.label} · ${g.family}`}
                >
                  <span
                    className="absolute inset-0 flex items-center justify-center text-[10px] font-semibold uppercase tracking-[0.15em] text-white"
                    style={{ textShadow: '0 1px 4px rgba(0,0,0,0.75)' }}
                  >
                    {g.label}
                  </span>
                  {g.family === 'violet' && (
                    <span className="absolute right-1 top-1 rounded bg-white/90 px-1 py-0.5 text-[7px] font-bold uppercase tracking-[0.15em] text-[var(--color-nmf-violet)]">
                      NMF
                    </span>
                  )}
                </button>
              ))}
            </div>
            <button
              onMouseDown={e => e.preventDefault()}
              onClick={() => send('clearGradient')}
              disabled={!focusActive}
              className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-border bg-white px-3 py-1.5 text-[11px] font-medium text-foreground hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Droplet className="h-3 w-3" /> Retirer le dégradé
            </button>
            <p className="mt-2 text-[10px] text-muted-foreground">
              {GRADIENTS.length} dégradés · 14 violets signature NMF · marche mieux sur les gros titres bold
            </p>
          </Section>

          <Section title="Fond de la slide active">
            <div className="mb-1 text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Aplats</div>
            <div className="flex flex-wrap gap-2">
              {SLIDE_BG_PRESETS.map(p => {
                const active = normalizeBg(slideBg) === normalizeBg(p.value);
                return (
                  <button
                    key={p.value}
                    title={p.label}
                    onMouseDown={e => e.preventDefault()}
                    onClick={() => send('setSlideBg', p.value)}
                    className={
                      'h-8 w-8 rounded-md border-2 transition ' +
                      (active ? 'border-[var(--color-nmf-violet)] ring-2 ring-[var(--color-nmf-violet)]/40' : 'border-border hover:border-[var(--color-nmf-violet)]/60')
                    }
                    style={{ background: p.value }}
                  />
                );
              })}
            </div>
            <CustomColorPickerRow onPick={hex => send('setSlideBg', hex)} />

            <div className="mt-3 mb-1 text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Dégradés</div>
            <div className="flex flex-wrap gap-2">
              {SLIDE_GRADIENT_PRESETS.map(p => {
                const active = normalizeBg(slideBg) === normalizeBg(p.value);
                return (
                  <button
                    key={p.value}
                    title={p.label}
                    onMouseDown={e => e.preventDefault()}
                    onClick={() => send('setSlideBg', p.value)}
                    className={
                      'h-10 w-10 rounded-md border-2 transition ' +
                      (active ? 'border-[var(--color-nmf-violet)] ring-2 ring-[var(--color-nmf-violet)]/40' : 'border-border hover:border-[var(--color-nmf-violet)]/60')
                    }
                    style={{ background: p.value }}
                  />
                );
              })}
            </div>

            <CustomGradientBuilder onApply={css => send('setSlideBg', css)} />
          </Section>

          <Section title="Quadrillage (Style 2 · cahier d'écolier)">
            <div className="mb-1 text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
              Couleur des carreaux · global
            </div>
            <div className="flex flex-wrap gap-2">
              {GRID_COLOR_PRESETS.map(p => {
                const active = hexToLower(gridColor) === hexToLower(p.value);
                return (
                  <button
                    key={p.value}
                    title={p.label}
                    onMouseDown={e => e.preventDefault()}
                    onClick={() => send('setGridColor', p.value)}
                    className={
                      'h-8 w-8 rounded-md border-2 transition ' +
                      (active ? 'border-[var(--color-nmf-violet)] ring-2 ring-[var(--color-nmf-violet)]/40' : 'border-border hover:border-[var(--color-nmf-violet)]/60')
                    }
                    style={{
                      background:
                        `linear-gradient(${p.value} 1.5px, transparent 1.5px), linear-gradient(90deg, ${p.value} 1.5px, transparent 1.5px), #F4EEDF`,
                      backgroundSize: '10px 10px',
                    }}
                  />
                );
              })}
            </div>
            <CustomColorPickerRow onPick={hex => send('setGridColor', hex)} />
            <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground">
              S'applique à tout le carousel (les opacités .22 / .32 sont auto-calculées). Sans effet sur les carousels Style 1 (pas de quadrillage).
            </p>
          </Section>

          {/* AI chat */}
          <Section title="Chat — demander à Claude">
            <p className="mb-2 text-[10px] leading-relaxed text-muted-foreground">
              Pour les gros changements (ajouter une slide, refondre la mise en page, changer la structure). Tape ta demande → envoyée au bridge. Tu vois la progression dans les toasts, l'iframe reload automatiquement à la fin.
            </p>
            <textarea
              value={chatInput}
              onChange={e => setChatInput(e.target.value)}
              onKeyDown={e => {
                if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); askClaude(); }
              }}
              placeholder={`Ex : "Ajoute une 5ème slide avec un témoignage client", "Change l'ordre des slides 2 et 3", "Refais le titre cover en plus impactant"`}
              rows={4}
              className="w-full resize-none rounded-md border border-border bg-[var(--color-nmf-creme)] px-3 py-2 text-sm leading-snug focus:border-[var(--color-nmf-violet)] focus:outline-none focus:ring-1 focus:ring-[var(--color-nmf-violet)]"
            />
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="text-[10px] text-muted-foreground">Ctrl+Enter pour envoyer</span>
              <button
                onClick={askClaude}
                disabled={!chatInput.trim() || chatSending}
                className="inline-flex items-center gap-1.5 rounded-md bg-[var(--color-nmf-violet)] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-[var(--color-nmf-violet)]/90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Sparkles className="h-3.5 w-3.5" /> {chatSending ? 'Envoi…' : 'Demander à Claude'}
                <Send className="h-3 w-3" />
              </button>
            </div>
          </Section>

          <div className="mt-auto border-t border-[#F1E9D7] px-5 py-3 text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
            Raccourcis : Ctrl+S sauver · Ctrl+Z/Y undo/redo · Ctrl+B/I gras/italic
          </div>
        </aside>
      </div>

      {/* Bubble menu flottant — Medium/Notion-style */}
      {bubble && (
        <div
          data-nmf-bubble="true"
          className="fixed z-[200] flex items-center gap-0.5 rounded-lg border border-[#1a1a1a]/10 bg-[#1A1A1A] px-1 py-1 shadow-[0_10px_36px_-8px_rgba(0,0,0,0.55)]"
          style={{
            left: bubble.x,
            top: bubble.y,
            transform: 'translate(-50%, -100%)',
            animation: 'nmf-bubble-in 140ms cubic-bezier(0.16,1,0.3,1)',
          }}
        >
          <BubbleBtn active={selState.bold} onClick={() => send('toggleBold')} title="Gras (Ctrl+B)">
            <Bold className="h-3.5 w-3.5" />
          </BubbleBtn>
          <BubbleBtn active={selState.italic} onClick={() => send('toggleItalic')} title="Italic (Ctrl+I)">
            <Italic className="h-3.5 w-3.5" />
          </BubbleBtn>
          <BubbleBtn onClick={() => send('wrapItalicViolet')} title="Italic violet NMF (Ctrl+Shift+V)">
            <span style={{ fontStyle: 'italic', color: '#9B7FEB', fontFamily: 'Cormorant Garamond, serif', fontWeight: 500 }} className="text-[13px] leading-none">
              Iv
            </span>
          </BubbleBtn>
          <BubbleBtn active={selState.underline} onClick={() => send('toggleUnderline')} title="Souligné">
            <Underline className="h-3.5 w-3.5" />
          </BubbleBtn>
          <div className="mx-0.5 h-4 w-px bg-white/15" />
          {NMF_PALETTE.slice(0, 4).map(c => (
            <button
              key={c.value}
              onMouseDown={e => e.preventDefault()}
              onClick={() => send('applyColor', c.value)}
              className="h-5 w-5 rounded-full border border-white/20 transition hover:scale-110"
              style={{ background: c.value }}
              title={c.name}
            />
          ))}
          <div
            className="absolute left-1/2 top-full h-0 w-0 -translate-x-1/2"
            style={{
              borderLeft: '6px solid transparent',
              borderRight: '6px solid transparent',
              borderTop: '6px solid #1A1A1A',
            }}
          />
          <style jsx>{`
            @keyframes nmf-bubble-in {
              from { opacity: 0; transform: translate(-50%, calc(-100% + 6px)); }
              to   { opacity: 1; transform: translate(-50%, -100%); }
            }
          `}</style>
        </div>
      )}
    </div>
  );
}

function BubbleBtn({
  active, onClick, children, title,
}: {
  active?: boolean;
  onClick: () => void;
  children: React.ReactNode;
  title?: string;
}) {
  return (
    <button
      onMouseDown={e => e.preventDefault()}
      onClick={onClick}
      title={title}
      className={
        'grid h-7 w-7 place-items-center rounded-md transition-colors ' +
        (active
          ? 'bg-[var(--color-nmf-violet)] text-white'
          : 'text-white/70 hover:bg-white/10 hover:text-white')
      }
    >
      {children}
    </button>
  );
}

function Section({ title, children, muted }: { title: string; children: React.ReactNode; muted?: boolean }) {
  return (
    <div className={'border-b border-[#F1E9D7] px-5 py-4 ' + (muted ? 'opacity-50' : '')}>
      <div className="mb-2 text-[9px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">{title}</div>
      {children}
    </div>
  );
}

function StyleBtn({ active, onClick, children, title }: { active?: boolean; onClick: () => void; children: React.ReactNode; title?: string }) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={
        'inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition ' +
        (active
          ? 'border-[var(--color-nmf-violet)] bg-[var(--color-nmf-violet)] text-white'
          : 'border-border bg-white text-foreground hover:bg-muted')
      }
    >
      {children}
    </button>
  );
}

// Dropdown export PNG — Tout / Cette slide / Sélection custom + qualité
function ExportMenu({
  totalSlides, currentSlide, quality, onSetQuality, onExportAll, onExportCurrent, onExportPick,
}: {
  totalSlides: number;
  currentSlide: number;
  quality: 1 | 2 | 3;
  onSetQuality: (q: 1 | 2 | 3) => void;
  onExportAll: () => void;
  onExportCurrent: () => void;
  onExportPick: (indices: number[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const t = setTimeout(() => document.addEventListener('mousedown', onClick), 50);
    return () => { clearTimeout(t); document.removeEventListener('mousedown', onClick); };
  }, [open]);

  const togglePick = (i: number) => {
    setPicked(prev => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i); else next.add(i);
      return next;
    });
  };
  const exportPicked = () => {
    if (picked.size === 0) return;
    onExportPick(Array.from(picked).sort((a, b) => a - b));
    setOpen(false);
  };

  return (
    <div ref={ref} className="relative">
      <button
        onMouseDown={e => e.preventDefault()}
        onClick={() => setOpen(o => !o)}
        className="inline-flex items-center gap-1.5 rounded-md border border-[var(--color-nmf-violet)]/40 bg-[var(--color-nmf-violet-bg)]/30 px-3 py-1.5 text-[11px] font-medium uppercase tracking-[0.15em] text-[var(--color-nmf-violet)] hover:bg-[var(--color-nmf-violet-bg)]/60"
        title="Exporter en PNG"
      >
        <Download className="h-3.5 w-3.5" /> Exporter PNG
      </button>
      {open && (
        <div className="absolute right-0 top-full z-50 mt-1 w-[300px] rounded-lg border border-border bg-white p-2 shadow-[0_12px_36px_-6px_rgba(0,0,0,0.25)]">
          {/* Sélecteur de qualité — 1x natif, 2x recommandé, 3x ultra HD */}
          <div className="px-3 pb-2 pt-1">
            <div className="mb-1.5 text-[9px] uppercase tracking-[0.18em] text-muted-foreground">
              Qualité du rendu
            </div>
            <div className="grid grid-cols-3 gap-1">
              {([1, 2, 3] as const).map(q => {
                const active = quality === q;
                const dims = q === 1 ? '1080×1350' : q === 2 ? '2160×2700' : '3240×4050';
                const label = q === 1 ? '1×' : q === 2 ? '2× ★' : '3× HD';
                return (
                  <button
                    key={q}
                    onMouseDown={e => e.preventDefault()}
                    onClick={() => onSetQuality(q)}
                    title={`${dims} — ${q === 2 ? 'recommandé (sweet spot qualité/taille)' : q === 3 ? 'ultra HD (fichier lourd)' : 'natif Instagram'}`}
                    className={
                      'flex flex-col items-center gap-0.5 rounded-md border px-2 py-1.5 text-[10px] transition ' +
                      (active
                        ? 'border-[var(--color-nmf-violet)] bg-[var(--color-nmf-violet)] text-white'
                        : 'border-border bg-white text-foreground hover:border-[var(--color-nmf-violet)]/60')
                    }
                  >
                    <span className="font-semibold">{label}</span>
                    <span className={'font-mono text-[8.5px] ' + (active ? 'opacity-85' : 'opacity-55')}>{dims}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="my-1 border-t border-border" />
          <button
            onMouseDown={e => e.preventDefault()}
            onClick={() => { onExportAll(); setOpen(false); }}
            className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-xs hover:bg-[var(--color-nmf-violet-bg)]/50"
          >
            <span><strong>Tout le carousel</strong> · {totalSlides} slides</span>
            <Download className="h-3.5 w-3.5 text-[var(--color-nmf-violet)]" />
          </button>
          <button
            onMouseDown={e => e.preventDefault()}
            onClick={() => { onExportCurrent(); setOpen(false); }}
            className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-xs hover:bg-[var(--color-nmf-violet-bg)]/50"
          >
            <span><strong>Cette slide</strong> · slide {currentSlide + 1}</span>
            <Download className="h-3.5 w-3.5 text-[var(--color-nmf-violet)]" />
          </button>
          <div className="my-1 border-t border-border" />
          <div className="px-3 pb-1 pt-2 text-[9px] uppercase tracking-[0.18em] text-muted-foreground">
            Sélection custom
          </div>
          <div className="grid grid-cols-4 gap-1 px-2 pb-2">
            {Array.from({ length: totalSlides }).map((_, i) => {
              const isPicked = picked.has(i);
              return (
                <button
                  key={i}
                  onMouseDown={e => e.preventDefault()}
                  onClick={() => togglePick(i)}
                  className={
                    'rounded-md border px-2 py-2 text-xs font-mono transition ' +
                    (isPicked
                      ? 'border-[var(--color-nmf-violet)] bg-[var(--color-nmf-violet)] text-white'
                      : 'border-border bg-white hover:border-[var(--color-nmf-violet)]/60')
                  }
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
          <button
            onMouseDown={e => e.preventDefault()}
            onClick={exportPicked}
            disabled={picked.size === 0}
            className="mx-2 mb-2 mt-1 inline-flex w-[calc(100%-1rem)] items-center justify-center gap-1.5 rounded-md bg-[var(--color-nmf-violet)] px-3 py-1.5 text-[11px] font-medium text-white hover:bg-[var(--color-nmf-violet)]/90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Download className="h-3 w-3" /> Exporter {picked.size} slide{picked.size > 1 ? 's' : ''}
          </button>
        </div>
      )}
    </div>
  );
}

// Picker custom : input color natif + bouton pipette (EyeDropper API)
function CustomColorPickerRow({
  onPick, disabled,
}: { onPick: (hex: string) => void; disabled?: boolean }) {
  const [supportsDropper, setSupportsDropper] = useState(false);
  useEffect(() => {
    // EyeDropper API : Chrome/Edge 95+, pas Safari
    setSupportsDropper(typeof (window as unknown as { EyeDropper?: unknown }).EyeDropper !== 'undefined');
  }, []);
  const pickWithDropper = async () => {
    try {
      const W = window as unknown as { EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> } };
      if (!W.EyeDropper) return;
      const dropper = new W.EyeDropper();
      const res = await dropper.open();
      onPick(res.sRGBHex);
    } catch { /* user cancelled */ }
  };
  return (
    <div className="mt-2 flex items-center gap-2">
      <label className="relative inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-md border-2 border-border bg-gradient-to-br from-red-400 via-purple-400 to-blue-400 px-2.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-white hover:scale-105 transition" style={{ textShadow: '0 1px 2px rgba(0,0,0,0.6)' }}>
        <input
          type="color"
          onChange={e => onPick(e.target.value)}
          disabled={disabled}
          className="absolute inset-0 cursor-pointer opacity-0 disabled:cursor-not-allowed"
          aria-label="Choisir une couleur custom"
        />
        Custom
      </label>
      {supportsDropper && (
        <button
          onMouseDown={e => e.preventDefault()}
          onClick={pickWithDropper}
          disabled={disabled}
          className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border-2 border-border bg-white px-2.5 text-[10px] font-medium hover:border-[var(--color-nmf-violet)] hover:bg-[var(--color-nmf-violet-bg)]/40 disabled:cursor-not-allowed disabled:opacity-40"
          title="Pipette : capture une couleur n'importe où à l'écran"
        >
          <Pipette className="h-3 w-3" /> Pipette
        </button>
      )}
      <input
        type="text"
        placeholder="#7B4FE0"
        onKeyDown={e => {
          if (e.key === 'Enter') {
            const v = (e.target as HTMLInputElement).value.trim();
            if (/^#?[0-9a-f]{3,8}$/i.test(v)) {
              onPick(v.startsWith('#') ? v : '#' + v);
              (e.target as HTMLInputElement).value = '';
            }
          }
        }}
        disabled={disabled}
        className="flex-1 rounded-md border border-border bg-white px-2 py-1.5 font-mono text-[10px] focus:border-[var(--color-nmf-violet)] focus:outline-none focus:ring-1 focus:ring-[var(--color-nmf-violet)] disabled:cursor-not-allowed disabled:opacity-40"
      />
    </div>
  );
}

function CustomGradientBuilder({ onApply }: { onApply: (css: string) => void }) {
  const [open, setOpen] = useState(false);
  const [angle, setAngle] = useState(145);
  const [c1, setC1] = useState('#F5F0E6');
  const [c2, setC2] = useState('#FAF7F2');
  const [c3, setC3] = useState('#EDE8F8');
  const [useMid, setUseMid] = useState(true);

  const css = useMid
    ? `linear-gradient(${angle}deg, ${c1} 0%, ${c2} 50%, ${c3} 100%)`
    : `linear-gradient(${angle}deg, ${c1} 0%, ${c3} 100%)`;

  return (
    <details
      className="mt-3 rounded-md border border-border bg-white/40 px-3 py-2"
      open={open}
      onToggle={e => setOpen((e.target as HTMLDetailsElement).open)}
    >
      <summary className="cursor-pointer select-none text-[10px] uppercase tracking-[0.18em] text-[var(--color-nmf-violet)]">
        Dégradé custom
      </summary>
      <div className="mt-2 flex flex-col gap-2">
        <div className="h-7 rounded border border-border" style={{ background: css }} />
        <label className="flex items-center gap-2 text-[11px]">
          <span className="min-w-[50px] text-muted-foreground">Angle</span>
          <input
            type="range"
            min={0}
            max={360}
            value={angle}
            onChange={e => setAngle(parseInt(e.target.value, 10))}
            className="flex-1 accent-[var(--color-nmf-violet)]"
          />
          <span className="min-w-[36px] text-right font-mono text-[10px]">{angle}°</span>
        </label>
        <label className="flex items-center gap-2 text-[11px]">
          <span className="min-w-[50px] text-muted-foreground">Début</span>
          <input type="color" value={c1} onChange={e => setC1(e.target.value)} className="h-6 w-8 cursor-pointer rounded border border-border bg-transparent p-0" />
          <span className="font-mono text-[10px] text-muted-foreground">{c1}</span>
        </label>
        <label className="flex items-center gap-2 text-[11px]">
          <span className="min-w-[50px] text-muted-foreground">Milieu</span>
          <input type="color" value={c2} onChange={e => setC2(e.target.value)} className="h-6 w-8 cursor-pointer rounded border border-border bg-transparent p-0" disabled={!useMid} />
          <input type="checkbox" checked={useMid} onChange={e => setUseMid(e.target.checked)} className="accent-[var(--color-nmf-violet)]" />
          <span className="text-[10px] text-muted-foreground">3 stops</span>
        </label>
        <label className="flex items-center gap-2 text-[11px]">
          <span className="min-w-[50px] text-muted-foreground">Fin</span>
          <input type="color" value={c3} onChange={e => setC3(e.target.value)} className="h-6 w-8 cursor-pointer rounded border border-border bg-transparent p-0" />
          <span className="font-mono text-[10px] text-muted-foreground">{c3}</span>
        </label>
        <button
          onMouseDown={e => e.preventDefault()}
          onClick={() => onApply(css)}
          className="mt-1 inline-flex items-center justify-center gap-1.5 rounded-md bg-[var(--color-nmf-violet)] px-3 py-1.5 text-[11px] font-medium text-white hover:bg-[var(--color-nmf-violet)]/90"
        >
          Appliquer ce dégradé
        </button>
      </div>
    </details>
  );
}

function SliderRow({
  min, max, step, value, onInput, displaySuffix, decimals, disabled, steppers,
}: {
  min: number; max: number; step: number; value: number;
  onInput: (v: number) => void;
  displaySuffix?: string;
  decimals?: number;
  disabled?: boolean;
  steppers?: Array<{ icon: React.ReactNode; onClick: () => void }>;
}) {
  const [local, setLocal] = useState(value);
  const draggingRef = useRef(false);
  // Resync sur changement de focus uniquement quand on ne drag pas
  useEffect(() => {
    if (!draggingRef.current) setLocal(value);
  }, [value]);

  const display = decimals != null ? local.toFixed(decimals) : Math.round(local);
  return (
    <div className="flex items-center gap-3">
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={local}
        disabled={disabled}
        onPointerDown={() => { draggingRef.current = true; }}
        onPointerUp={() => { draggingRef.current = false; }}
        onPointerCancel={() => { draggingRef.current = false; }}
        onChange={e => {
          const v = parseFloat(e.target.value);
          setLocal(v);
          onInput(v);
        }}
        className="flex-1 accent-[var(--color-nmf-violet)] disabled:opacity-40"
      />
      <div className="min-w-[48px] text-right font-mono text-xs font-medium tabular-nums">
        {display}{displaySuffix || ''}
      </div>
      {steppers && (
        <div className="flex gap-0.5">
          {steppers.map((s, i) => (
            <button
              key={i}
              disabled={disabled}
              onClick={() => {
                s.onClick();
                // tweak local immédiat pour les boutons +/−
                if (decimals == null) setLocal(v => Math.max(min, Math.min(max, v + (i === 0 ? -2 : +2))));
              }}
              className="grid h-6 w-6 place-items-center rounded border border-border bg-white hover:bg-muted disabled:opacity-40"
            >
              {s.icon}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
