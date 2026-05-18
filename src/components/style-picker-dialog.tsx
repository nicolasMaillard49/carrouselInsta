'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Sparkles, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { CarouselStyle } from '@/lib/idea-bridge';

type StyleOption = {
  key: CarouselStyle;
  family: 'editorial' | 'papier';
  label: string;
  subLabel: string;
  description: string;
  preview: React.ReactNode;
};

const OPTIONS: StyleOption[] = [
  {
    key: 'editorial-clair',
    family: 'editorial',
    label: 'Style 1',
    subLabel: 'Éditorial NMF · Clair',
    description: 'Beige/crème, dégradé violet pâle, serif massif, orbs flous. Premium, posé.',
    preview: (
      <div className="absolute inset-0 overflow-hidden rounded-md">
        <div className="absolute inset-0" style={{
          background: 'linear-gradient(145deg, #F5F0E6 0%, #FAF7F2 45%, #EDE8F8 100%)',
        }} />
        <div className="absolute -right-4 -top-4 h-20 w-20 rounded-full" style={{
          background: 'radial-gradient(circle, rgba(155,127,235,0.45) 0%, transparent 65%)',
        }} />
        <div className="absolute inset-0 flex flex-col items-center justify-center px-3 text-center">
          <div className="text-[8px] uppercase tracking-[0.2em] text-[#7B4FE0]/70">NMF · 01/04</div>
          <div className="mt-1 font-display text-[13px] font-bold leading-tight text-[#1A1A1A]">
            Le <span className="italic text-[#7B4FE0]">site</span>,<br />ton terrain.
          </div>
          <div className="mt-1.5 h-[1.5px] w-4 bg-[#7B4FE0]" />
        </div>
      </div>
    ),
  },
  {
    key: 'editorial-sombre',
    family: 'editorial',
    label: 'Style 1',
    subLabel: 'Éditorial NMF · Sombre',
    description: 'Noir profond, dégradé vers violet, serif massif. Impact, autorité.',
    preview: (
      <div className="absolute inset-0 overflow-hidden rounded-md">
        <div className="absolute inset-0" style={{
          background: 'linear-gradient(160deg, #0F0F18 0%, #1A1A1A 55%, #1F1530 100%)',
        }} />
        <div className="absolute -right-4 -top-4 h-20 w-20 rounded-full" style={{
          background: 'radial-gradient(circle, rgba(123,79,224,0.55) 0%, transparent 65%)',
        }} />
        <div className="absolute inset-0 flex flex-col items-center justify-center px-3 text-center">
          <div className="text-[8px] uppercase tracking-[0.2em] text-white/40">NMF · 01/04</div>
          <div className="mt-1 font-display text-[13px] font-bold leading-tight text-[#F0EDE8]">
            Ton <span className="italic text-[#9B7FEB]">insta</span><br/>n&apos;est pas.
          </div>
          <div className="mt-1.5 h-[1.5px] w-4 bg-[#7B4FE0]" />
        </div>
      </div>
    ),
  },
  {
    key: 'papier-marker',
    family: 'papier',
    label: 'Style 2',
    subLabel: 'Papier-Marker · Cahier',
    description: 'Papier texturé, quadrillage 5mm, surligneur fluo, soulignements main levée.',
    preview: (
      <div className="absolute inset-0 overflow-hidden rounded-md">
        <div className="absolute inset-0" style={{
          background: 'linear-gradient(135deg, #F8F3E6 0%, #F4EEDF 50%, #EFE9D8 100%)',
        }} />
        {/* mini quadrillage */}
        <div className="absolute inset-0" style={{
          backgroundImage:
            'linear-gradient(rgba(80,100,140,0.2) 1px, transparent 1px), linear-gradient(90deg, rgba(80,100,140,0.2) 1px, transparent 1px)',
          backgroundSize: '10px 10px',
        }} />
        <div className="absolute inset-0 flex flex-col items-center justify-center px-3 text-center">
          <div className="text-[8px] uppercase tracking-[0.2em] text-[#6B6B6B]">NMF · 03/08</div>
          <div className="relative mt-1 font-display text-[13px] font-bold italic leading-tight text-[#141414]">
            <span className="relative inline-block">
              <span className="absolute inset-x-[-2px] top-[40%] bottom-[-2px] -z-10 rounded-sm bg-[#F8B5C5] opacity-80" style={{ transform: 'rotate(-0.8deg)' }} />
              1. La vitesse
            </span>
          </div>
          <div className="mt-1 text-[9px] text-[#141414]">
            <span className="relative inline-block">
              <span className="underline decoration-[#C84444] decoration-2 underline-offset-2">3 sec</span>
            </span>
            {' '}max.
          </div>
        </div>
      </div>
    ),
  },
];

export type StylePickerDialogProps = {
  open: boolean;
  hook?: string;
  defaultStyle?: CarouselStyle;
  onClose: () => void;
  onConfirm: (style: CarouselStyle) => void;
};

export function StylePickerDialog({
  open,
  hook,
  defaultStyle = 'editorial-clair',
  onClose,
  onConfirm,
}: StylePickerDialogProps) {
  const [selected, setSelected] = useState<CarouselStyle>(defaultStyle);

  useEffect(() => {
    if (open) setSelected(defaultStyle);
  }, [open, defaultStyle]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) onConfirm(selected);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, selected, onClose, onConfirm]);

  if (!open) return null;
  if (typeof window === 'undefined') return null; // SSR guard

  const dialog = (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center p-4"
      style={{ animation: 'nmf-sp-backdrop-in 200ms ease-out' }}
      onClick={e => e.stopPropagation()}
      onMouseDown={e => e.stopPropagation()}
    >
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={e => { e.stopPropagation(); onClose(); }}
      />

      <div
        className="relative w-full max-w-3xl overflow-hidden rounded-2xl border border-border bg-card shadow-[0_24px_80px_-16px_rgba(0,0,0,0.55)]"
        style={{ animation: 'nmf-sp-dialog-in 240ms cubic-bezier(0.16,1,0.3,1)' }}
        role="dialog"
        aria-modal="true"
        onClick={e => e.stopPropagation()}
      >
        <header className="flex items-start justify-between gap-4 border-b border-border px-7 pb-5 pt-6">
          <div>
            <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.22em] text-[var(--color-nmf-violet)]">
              <Sparkles className="h-3 w-3" />
              Choix du style
            </div>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-tight">
              Quel <span className="italic font-normal text-[var(--color-nmf-violet)]">style</span> pour ce carousel ?
            </h2>
            {hook && (
              <p className="mt-1 text-sm text-muted-foreground line-clamp-2">
                <span className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground/70 mr-1">Sujet ·</span>
                {hook}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="shrink-0 rounded-lg p-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground"
            aria-label="Fermer"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="grid gap-3 px-7 py-6 sm:grid-cols-3">
          {OPTIONS.map(opt => {
            const isSelected = selected === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => setSelected(opt.key)}
                onDoubleClick={() => onConfirm(opt.key)}
                className={cn(
                  'group relative flex flex-col rounded-xl border bg-background p-3 text-left transition focus:outline-none',
                  isSelected
                    ? 'border-[var(--color-nmf-violet)] ring-2 ring-[var(--color-nmf-violet)]/30 shadow-[0_8px_24px_-12px_rgba(123,79,224,0.45)]'
                    : 'border-border hover:border-[var(--color-nmf-violet)]/40 hover:shadow-sm',
                )}
              >
                {/* preview */}
                <div className="relative aspect-[4/5] w-full overflow-hidden rounded-md border border-border/60">
                  {opt.preview}
                </div>

                {/* meta */}
                <div className="mt-3 flex items-center gap-1.5 text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                  <span className="font-mono font-medium text-[var(--color-nmf-violet)]">{opt.label}</span>
                  <span>·</span>
                  <span>{opt.family === 'editorial' ? 'Éditorial' : 'Papier'}</span>
                </div>
                <div className="mt-1 font-display text-[15px] font-bold leading-tight tracking-tight">
                  {opt.subLabel}
                </div>
                <p className="mt-1.5 text-[12px] leading-relaxed text-muted-foreground">
                  {opt.description}
                </p>

                {/* check */}
                {isSelected && (
                  <div className="absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full bg-[var(--color-nmf-violet)] text-white shadow-md">
                    <Sparkles className="h-3 w-3" />
                  </div>
                )}
              </button>
            );
          })}
        </div>

        <footer className="flex items-center justify-between gap-2 border-t border-border bg-muted/30 px-7 py-4">
          <div className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            ⌘/Ctrl + Entrée pour confirmer · Double-clic sur une carte
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={onClose} className="h-9 rounded-lg text-[11px] uppercase tracking-[0.12em]">
              Annuler
            </Button>
            <Button
              onClick={() => onConfirm(selected)}
              className="h-9 gap-2 rounded-lg bg-[var(--color-nmf-violet)] text-[11px] uppercase tracking-[0.12em] hover:bg-[var(--color-nmf-violet)]/90"
            >
              Envoyer à Claude <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </footer>
      </div>

      <style jsx>{`
        @keyframes nmf-sp-backdrop-in {
          from { opacity: 0; }
          to   { opacity: 1; }
        }
        @keyframes nmf-sp-dialog-in {
          from { opacity: 0; transform: translateY(10px) scale(0.98); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>
    </div>
  );

  // Portal au document.body : évite que les ancêtres avec transform/filter/perspective
  // (ex. PostCard hover:-translate-y-0.5) cassent le `fixed inset-0` du dialog.
  // Les clics restent isolés grâce aux stopPropagation ajoutés ci-dessus.
  return createPortal(dialog, document.body);
}
