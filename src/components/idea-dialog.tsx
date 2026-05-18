'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { X, Sparkles, Send, Loader2, AlertCircle, Check, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useNotifications, type NotifEvent } from '@/components/notification-center';
import { startBrainstorm, sendAngle, type IdeaAngle, type CarouselStyle } from '@/lib/idea-bridge';
import { StylePickerDialog } from '@/components/style-picker-dialog';
import { cn } from '@/lib/utils';

type Step =
  | { kind: 'idle' }
  | { kind: 'waiting'; brainstormId: string; topic: string }
  | { kind: 'angles'; brainstormId: string; topic: string; angles: IdeaAngle[] }
  | { kind: 'sent'; hook: string };

type Status = 'idle' | 'sending' | 'bridge-down' | 'error';

const SUGGESTED = [
  'Pourquoi un audit gratuit en 24h',
  'Les vraies différences Wix vs WordPress vs sur-mesure',
  'Combien coûte vraiment un site qui convertit',
  'Avant/après — refonte d\'un site client',
];

export function IdeaDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { events } = useNotifications();
  const [step, setStep] = useState<Step>({ kind: 'idle' });
  const [topic, setTopic] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const [errMsg, setErrMsg] = useState<string>('');
  const [pendingAngle, setPendingAngle] = useState<IdeaAngle | null>(null);

  // Reset à l'ouverture
  useEffect(() => {
    if (open) {
      setStep({ kind: 'idle' });
      setTopic('');
      setStatus('idle');
      setErrMsg('');
    }
  }, [open]);

  // Echap pour fermer
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  // Détection du résultat brainstorm via les events SSE
  const brainstormId = step.kind === 'waiting' ? step.brainstormId : null;
  useEffect(() => {
    if (!brainstormId) return;
    const match = events.find(e => e.type === 'brainstorm-result' && (e as NotifEvent & { brainstormId?: string }).brainstormId === brainstormId);
    if (match) {
      const m = match as NotifEvent & { brainstormId: string; topic?: string; angles?: IdeaAngle[] };
      if (Array.isArray(m.angles) && m.angles.length > 0) {
        setStep({
          kind: 'angles',
          brainstormId,
          topic: m.topic || (step.kind === 'waiting' ? step.topic : ''),
          angles: m.angles,
        });
      }
    }
  }, [events, brainstormId, step]);

  const submit = useCallback(async () => {
    const t = topic.trim();
    if (!t) return;
    setStatus('sending');
    setErrMsg('');
    const r = await startBrainstorm(t);
    if (r.kind === 'ok') {
      setStep({ kind: 'waiting', brainstormId: r.brainstormId, topic: t });
      setStatus('idle');
    } else if (r.kind === 'bridge-down') {
      setStatus('bridge-down');
      setErrMsg('Bridge offline — démarre `npm run bridge`');
    } else {
      setStatus('error');
      setErrMsg(r.message);
    }
  }, [topic]);

  // Choisir un angle ouvre maintenant le sélecteur de style
  const chooseAngle = useCallback((angle: IdeaAngle) => {
    if (step.kind !== 'angles') return;
    setPendingAngle(angle);
  }, [step]);

  // Envoi réel après confirmation du style
  const confirmStyle = useCallback(async (style: CarouselStyle) => {
    if (step.kind !== 'angles' || !pendingAngle) return;
    const angle = pendingAngle;
    setPendingAngle(null);
    setStatus('sending');
    const r = await sendAngle(step.topic, angle, style);
    if (r.kind === 'sent') {
      setStep({ kind: 'sent', hook: angle.hook });
      setStatus('idle');
      setTimeout(() => onClose(), 1800);
    } else if (r.kind === 'bridge-down') {
      setStatus('bridge-down');
      setErrMsg('Bridge offline');
    } else {
      setStatus('error');
      setErrMsg(r.message);
    }
  }, [step, pendingAngle, onClose]);

  // Préselectionne 1A / 1B selon le hint de l'angle
  const defaultStyleFor = (angle: IdeaAngle | null): CarouselStyle => {
    if (!angle) return 'editorial-clair';
    if (angle.style === 'sombre') return 'editorial-sombre';
    return 'editorial-clair';
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-4"
      style={{ animation: 'nmf-backdrop-in 200ms ease-out' }}
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/55 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Dialog */}
      <div
        className="relative w-full max-w-2xl overflow-hidden rounded-2xl border border-border bg-card shadow-[0_24px_80px_-16px_rgba(0,0,0,0.5)]"
        style={{ animation: 'nmf-dialog-in 240ms cubic-bezier(0.16,1,0.3,1)' }}
        role="dialog"
        aria-modal="true"
      >
        <header className="flex items-start justify-between gap-4 border-b border-border px-7 pb-5 pt-6">
          <div>
            <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.22em] text-[var(--color-nmf-violet)]">
              <Sparkles className="h-3 w-3" />
              Nouvelle idée · Brainstorm
            </div>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-tight">
              {step.kind === 'idle' && <>Donne un sujet, je propose <span className="italic font-normal text-[var(--color-nmf-violet)]">3-5 angles</span>.</>}
              {step.kind === 'waiting' && <>Brainstorm <span className="italic font-normal text-[var(--color-nmf-violet)]">en cours…</span></>}
              {step.kind === 'angles' && <>Choisis un <span className="italic font-normal text-[var(--color-nmf-violet)]">angle</span>.</>}
              {step.kind === 'sent' && <><span className="italic font-normal text-[var(--color-nmf-violet)]">Envoyé</span> à Claude Code.</>}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="shrink-0 rounded-lg p-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground"
            aria-label="Fermer"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="max-h-[60vh] overflow-y-auto px-7 py-6">
          {/* STEP IDLE — input topic */}
          {step.kind === 'idle' && (
            <div className="space-y-5">
              <div>
                <label className="text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                  Sujet · une phrase, en clair
                </label>
                <textarea
                  value={topic}
                  onChange={e => setTopic(e.target.value)}
                  onKeyDown={e => {
                    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') submit();
                  }}
                  rows={3}
                  placeholder="Ex. Pourquoi un audit gratuit en 24h ?"
                  autoFocus
                  className="mt-2 w-full resize-none rounded-lg border border-border bg-background px-4 py-3 text-sm text-foreground outline-none ring-0 transition focus:border-[var(--color-nmf-violet)] focus:ring-2 focus:ring-[var(--color-nmf-violet)]/20"
                />
                <div className="mt-1.5 text-[10px] text-muted-foreground">
                  ⌘/Ctrl + Entrée pour envoyer
                </div>
              </div>

              <div>
                <div className="text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                  Inspiration
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {SUGGESTED.map(s => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setTopic(s)}
                      className="rounded-full border border-border bg-background px-3 py-1.5 text-[11px] text-muted-foreground transition hover:border-[var(--color-nmf-violet)]/40 hover:bg-[var(--color-nmf-violet)]/8 hover:text-foreground"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              {errMsg && (
                <div className="flex items-start gap-2 rounded-lg border border-[var(--color-phase-conversion)]/40 bg-[var(--color-phase-conversion)]/8 px-3 py-2 text-sm text-[var(--color-phase-conversion)]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{errMsg}</span>
                </div>
              )}
            </div>
          )}

          {/* STEP WAITING — en attente du retour Claude */}
          {step.kind === 'waiting' && (
            <div className="space-y-4">
              <div className="rounded-lg border border-[var(--color-nmf-violet)]/30 bg-[var(--color-nmf-violet)]/6 px-4 py-3">
                <div className="text-[10px] uppercase tracking-[0.18em] text-[var(--color-nmf-violet)]">Sujet</div>
                <div className="mt-1 text-sm font-medium">{step.topic}</div>
              </div>
              <div className="flex items-start gap-3 rounded-lg border border-border bg-muted/40 px-4 py-3">
                <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-[var(--color-nmf-violet)]" />
                <div className="text-sm leading-relaxed">
                  Le brainstorm est en queue. Tape{' '}
                  <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">/next</code>{' '}
                  dans Claude Code — les angles s'afficheront ici dès que Claude répond.
                </div>
              </div>
            </div>
          )}

          {/* STEP ANGLES — choix d'un angle */}
          {step.kind === 'angles' && (
            <div className="space-y-3">
              <div className="rounded-lg border border-[var(--color-nmf-violet)]/30 bg-[var(--color-nmf-violet)]/6 px-4 py-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-[10px] uppercase tracking-[0.18em] text-[var(--color-nmf-violet)]">Sujet</div>
                    <div className="mt-1 text-sm font-medium">{step.topic}</div>
                  </div>
                  <button
                    onClick={() => setStep({ kind: 'idle' })}
                    className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2.5 py-1 text-[10px] uppercase tracking-[0.12em] text-muted-foreground transition hover:text-foreground"
                  >
                    <ArrowLeft className="h-3 w-3" /> Recommencer
                  </button>
                </div>
              </div>

              {step.angles.map((a, i) => (
                <AngleCard
                  key={i}
                  index={i}
                  angle={a}
                  onChoose={() => chooseAngle(a)}
                  disabled={status === 'sending'}
                />
              ))}

              {errMsg && (
                <div className="flex items-start gap-2 rounded-lg border border-[var(--color-phase-conversion)]/40 bg-[var(--color-phase-conversion)]/8 px-3 py-2 text-sm text-[var(--color-phase-conversion)]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{errMsg}</span>
                </div>
              )}
            </div>
          )}

          {/* STEP SENT — succès */}
          {step.kind === 'sent' && (
            <div className="flex flex-col items-center gap-3 py-8 text-center">
              <div className="grid h-14 w-14 place-items-center rounded-full bg-[var(--color-phase-autorite)]/15 text-[var(--color-phase-autorite)]">
                <Check className="h-7 w-7" />
              </div>
              <div className="font-display text-xl font-bold tracking-tight">{step.hook}</div>
              <div className="text-sm text-muted-foreground">
                Tape <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">/next</code> dans Claude Code pour lancer la génération.
              </div>
            </div>
          )}
        </div>

        {/* Footer actions */}
        {step.kind === 'idle' && (
          <footer className="flex items-center justify-end gap-2 border-t border-border bg-muted/30 px-7 py-4">
            <Button variant="outline" onClick={onClose} className="h-9 rounded-lg text-[11px] uppercase tracking-[0.12em]">
              Annuler
            </Button>
            <Button
              onClick={submit}
              disabled={!topic.trim() || status === 'sending'}
              className={cn(
                'h-9 gap-2 rounded-lg bg-[var(--color-nmf-violet)] text-[11px] uppercase tracking-[0.12em] hover:bg-[var(--color-nmf-violet)]/90',
                status === 'sending' && 'opacity-60',
              )}
            >
              {status === 'sending'
                ? <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Envoi…</>
                : <><Send className="h-3.5 w-3.5" /> Proposer 3-5 angles</>}
            </Button>
          </footer>
        )}
      </div>

      <style jsx>{`
        @keyframes nmf-backdrop-in {
          from { opacity: 0; }
          to   { opacity: 1; }
        }
        @keyframes nmf-dialog-in {
          from { opacity: 0; transform: translateY(10px) scale(0.98); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>

      {/* Sélecteur de style — s'ouvre après le choix d'un angle */}
      <StylePickerDialog
        open={pendingAngle !== null}
        hook={pendingAngle?.hook}
        defaultStyle={defaultStyleFor(pendingAngle)}
        onClose={() => setPendingAngle(null)}
        onConfirm={confirmStyle}
      />
    </div>
  );
}

function AngleCard({
  index,
  angle,
  onChoose,
  disabled,
}: {
  index: number;
  angle: IdeaAngle;
  onChoose: () => void;
  disabled: boolean;
}) {
  const styleTag = angle.style === 'sombre' ? 'Sombre' : angle.style === 'mix' ? 'Mix' : 'Clair';
  return (
    <div className="group relative rounded-xl border border-border bg-background p-4 transition hover:border-[var(--color-nmf-violet)]/50 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
            <span className="font-mono font-medium text-[var(--color-nmf-violet)]">#{String(index + 1).padStart(2, '0')}</span>
            <span>·</span>
            <span>{angle.format}</span>
            <span>·</span>
            <span>{styleTag}</span>
            {angle.pillar && <><span>·</span><span>{angle.pillar}</span></>}
          </div>
          <div className="mt-1.5 font-display text-lg font-bold leading-tight tracking-tight">
            {angle.hook}
          </div>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground line-clamp-3">
            {angle.angle}
          </p>
          <div className="mt-2.5 text-[11px] italic text-[var(--color-nmf-violet)] line-clamp-2">
            → {angle.cta}
          </div>
        </div>
      </div>
      <div className="mt-3 flex justify-end">
        <Button
          size="sm"
          onClick={onChoose}
          disabled={disabled}
          className="h-8 gap-1.5 rounded-lg bg-[var(--color-nmf-violet)] px-3 text-[11px] uppercase tracking-[0.12em] hover:bg-[var(--color-nmf-violet)]/90"
        >
          <Send className="h-3 w-3" />
          Générer ce carousel
        </Button>
      </div>
    </div>
  );
}
