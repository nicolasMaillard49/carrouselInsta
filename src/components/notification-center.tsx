'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CheckCircle2, AlertCircle, Inbox, X, WifiOff, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export type NotifEvent = {
  id: string;
  ts: string;
  type: 'queued' | 'progress' | 'done' | 'error' | 'brainstorm-result' | string;
  postId?: string;
  hook?: string;
  format?: string;
  file?: string;
  message?: string;
  replay?: boolean;
  kind?: 'brainstorm' | string;
  brainstormId?: string;
  topic?: string;
  angles?: unknown;
};

type ActiveToast = {
  key: string;            // postId si dispo, sinon evt.id
  startedAt: number;      // ms epoch — sert pour la barre de progression
  evt: NotifEvent;        // event courant (queued → progress → done/error)
  completedAt?: number;   // ms epoch quand done/error arrive
};

type Ctx = {
  events: NotifEvent[];
  unreadGalerie: number;
  bridgeOnline: boolean;
};

const NotifCtx = createContext<Ctx | null>(null);

const BRIDGE_URL = process.env.NEXT_PUBLIC_BRIDGE_URL || 'http://localhost:3738';
const LS_LAST_SEEN = 'nmf:lastSeenGalerieTs';
const FINAL_TOAST_DURATION = 6500;       // toast done/error visible 6.5s
const INFLIGHT_MAX_DURATION = 5 * 60_000; // sécurité : retire une toast en cours après 5min sans done

export function NotificationProvider({ children }: { children: ReactNode }) {
  const [events, setEvents] = useState<NotifEvent[]>([]);
  const [toasts, setToasts] = useState<ActiveToast[]>([]);
  const [bridgeOnline, setBridgeOnline] = useState(false);
  const [lastSeenTs, setLastSeenTs] = useState<string>('');
  const [hydrated, setHydrated] = useState(false);
  const pathname = usePathname();
  const knownIds = useRef<Set<string>>(new Set());
  const dismissTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  useEffect(() => {
    setLastSeenTs(localStorage.getItem(LS_LAST_SEEN) || '');
    setHydrated(true);
  }, []);

  // SSE connection avec reconnexion
  useEffect(() => {
    let es: EventSource | null = null;
    let cancelled = false;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

    const connect = () => {
      if (cancelled) return;
      try {
        es = new EventSource(`${BRIDGE_URL}/events`);
      } catch {
        reconnectTimer = setTimeout(connect, 3000);
        return;
      }
      es.onopen = () => setBridgeOnline(true);
      es.onerror = () => {
        setBridgeOnline(false);
        es?.close();
        es = null;
        reconnectTimer = setTimeout(connect, 3000);
      };
      es.onmessage = (e) => {
        try {
          const evt: NotifEvent = JSON.parse(e.data);
          if (knownIds.current.has(evt.id)) return;
          knownIds.current.add(evt.id);
          setEvents(prev => [...prev, evt].slice(-50));
          if (evt.replay) return;

          // Pour brainstorm-result : associé au brainstormId (lui-même utilisé comme postId par /next)
          const isBrainstormResult = evt.type === 'brainstorm-result';
          const key = evt.brainstormId || evt.postId || evt.id;
          const isFinal = evt.type === 'done' || evt.type === 'error' || isBrainstormResult;
          const now = Date.now();

          setToasts(prev => {
            const existing = prev.find(t => t.key === key);
            if (existing) {
              // Pour un brainstorm-result, on ne remplace pas le label mais on marque comme terminé
              // (l'utilisateur voit les angles dans la dialog, pas dans le toast)
              if (isBrainstormResult) {
                return prev.map(t => t.key === key
                  ? { ...t, completedAt: now, evt: { ...t.evt, type: 'done', message: 'Angles reçus · voir la dialog' } }
                  : t,
                );
              }
              return prev.map(t => t.key === key
                ? { ...t, evt, completedAt: isFinal ? now : t.completedAt }
                : t,
              );
            }
            // Si brainstorm-result arrive sans toast actif (dialog déjà ouverte), pas de toast
            if (isBrainstormResult) return prev;
            return [...prev, {
              key,
              startedAt: now,
              evt,
              completedAt: isFinal ? now : undefined,
            }];
          });

          // Replace previous dismissal timer for this key
          const prevTimer = dismissTimers.current.get(key);
          if (prevTimer) clearTimeout(prevTimer);

          if (isFinal) {
            const t = setTimeout(() => {
              setToasts(prev => prev.filter(x => x.key !== key));
              dismissTimers.current.delete(key);
            }, FINAL_TOAST_DURATION);
            dismissTimers.current.set(key, t);
          } else {
            // Filet de sécurité : si done/error n'arrive jamais, retire au bout de 5min
            const t = setTimeout(() => {
              setToasts(prev => prev.filter(x => x.key !== key || x.completedAt));
              dismissTimers.current.delete(key);
            }, INFLIGHT_MAX_DURATION);
            dismissTimers.current.set(key, t);
          }
        } catch {}
      };
    };
    connect();
    return () => {
      cancelled = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      es?.close();
      dismissTimers.current.forEach(clearTimeout);
      dismissTimers.current.clear();
    };
  }, []);

  // Auto-mark seen quand on visite /galerie
  useEffect(() => {
    if (!hydrated) return;
    if (pathname === '/galerie') {
      const now = new Date().toISOString();
      localStorage.setItem(LS_LAST_SEEN, now);
      setLastSeenTs(now);
    }
  }, [pathname, hydrated, events.length]);

  const unreadGalerie = events.filter(e => e.type === 'done' && (!lastSeenTs || e.ts > lastSeenTs)).length;

  const dismiss = useCallback((key: string) => {
    const timer = dismissTimers.current.get(key);
    if (timer) clearTimeout(timer);
    dismissTimers.current.delete(key);
    setToasts(prev => prev.filter(t => t.key !== key));
  }, []);

  return (
    <NotifCtx.Provider value={{ events, unreadGalerie, bridgeOnline }}>
      {children}
      <ToastContainer toasts={toasts} onDismiss={dismiss} bridgeOnline={bridgeOnline} hydrated={hydrated} />
    </NotifCtx.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotifCtx);
  if (!ctx) return { events: [], unreadGalerie: 0, bridgeOnline: false };
  return ctx;
}

function ToastContainer({
  toasts,
  onDismiss,
  bridgeOnline,
  hydrated,
}: {
  toasts: ActiveToast[];
  onDismiss: (key: string) => void;
  bridgeOnline: boolean;
  hydrated: boolean;
}) {
  return (
    <div className="pointer-events-none fixed bottom-6 right-6 z-[100] flex flex-col items-end gap-2">
      {hydrated && !bridgeOnline && (
        <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-[var(--color-pillar-education)]/40 bg-white px-3 py-1.5 text-[10px] uppercase tracking-[0.18em] text-[var(--color-pillar-education)] shadow-sm">
          <WifiOff className="h-3 w-3" />
          Bridge offline
        </div>
      )}
      {toasts.map(t => <Toast key={t.key} toast={t} onDismiss={() => onDismiss(t.key)} />)}
    </div>
  );
}

// Barre asymptotique : 1 - exp(-t/TAU). À TAU=45s : 50% en 31s, 80% en 72s, 95% en 135s.
// On cape à 0.95 pour garder la "marche finale" jusqu'à 100% au done.
const TAU_MS = 45_000;
function inflightProgress(elapsedMs: number) {
  return Math.min(0.95, 1 - Math.exp(-elapsedMs / TAU_MS));
}

function Toast({ toast, onDismiss }: { toast: ActiveToast; onDismiss: () => void }) {
  const { evt, startedAt, completedAt } = toast;
  const isDone = evt.type === 'done';
  const isError = evt.type === 'error';
  const isInflight = !isDone && !isError;

  // Tick toutes les 500ms pour rafraîchir la barre/compteur tant qu'on est in-flight
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!isInflight) return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [isInflight]);

  const elapsedMs = (completedAt ?? now) - startedAt;
  const elapsedSec = Math.max(0, Math.floor(elapsedMs / 1000));
  const minSec = elapsedSec >= 60
    ? `${Math.floor(elapsedSec / 60)}m${String(elapsedSec % 60).padStart(2, '0')}`
    : `${elapsedSec}s`;

  const progress = isDone || isError ? 1 : inflightProgress(elapsedMs);

  const isBrainstorm = evt.kind === 'brainstorm' || (typeof evt.postId === 'string' && evt.postId.startsWith('bs-')) || (typeof evt.brainstormId === 'string');
  const label = isDone && isBrainstorm ? 'Angles reçus'
              : isDone ? 'Carousel généré'
              : isError ? 'Erreur génération'
              : evt.type === 'progress' && isBrainstorm ? `Claude propose des angles… · ${minSec}`
              : evt.type === 'progress' ? `Claude génère… · ${minSec}`
              : evt.type === 'queued' && isBrainstorm ? `Brainstorm en queue · ${minSec}`
              : evt.type === 'queued' ? `Prompt en queue · ${minSec}`
              : evt.type;

  const isQueuedOnly = evt.type === 'queued';

  return (
    <div
      className={cn(
        'pointer-events-auto w-[360px] overflow-hidden rounded-xl border bg-white shadow-[0_8px_30px_-8px_rgba(0,0,0,0.18)]',
        isDone && 'border-[var(--color-phase-autorite)]/50',
        isError && 'border-[var(--color-phase-conversion)]/50',
        isInflight && 'border-[var(--color-nmf-violet)]/40',
      )}
      style={{ animation: 'nmf-toast-in 220ms cubic-bezier(0.16,1,0.3,1)' }}
    >
      <div className="flex items-start gap-3 px-4 py-3">
        <div className="mt-0.5 shrink-0">
          {isDone && <CheckCircle2 className="h-5 w-5 text-[var(--color-phase-autorite)]" />}
          {isError && <AlertCircle className="h-5 w-5 text-[var(--color-phase-conversion)]" />}
          {isQueuedOnly && <Inbox className="h-5 w-5 text-[var(--color-nmf-violet)]" />}
          {isInflight && !isQueuedOnly && <Loader2 className="h-5 w-5 animate-spin text-[var(--color-nmf-violet)]" />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            {label}
          </div>
          <div className="mt-1 line-clamp-2 text-sm font-medium leading-snug text-foreground">
            {evt.hook || evt.message || evt.file || '—'}
          </div>
          {isDone && (
            <Link
              href="/galerie"
              className="mt-2 inline-block text-[11px] font-medium uppercase tracking-[0.15em] text-[var(--color-nmf-violet)] hover:underline"
            >
              Voir la galerie →
            </Link>
          )}
          {isQueuedOnly && elapsedSec > 4 && (
            <div className="mt-1 text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
              Tape <code className="rounded bg-muted px-1 py-0.5 font-mono">/next</code> dans Claude Code
            </div>
          )}
        </div>
        <button
          onClick={onDismiss}
          className="shrink-0 rounded p-1 text-muted-foreground transition hover:bg-muted hover:text-foreground"
          aria-label="Fermer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      {/* Barre de progression */}
      <div className="relative h-1.5 bg-muted/60">
        <div
          className={cn(
            'absolute inset-y-0 left-0',
            isDone && 'bg-[var(--color-phase-autorite)]',
            isError && 'bg-[var(--color-phase-conversion)]',
            isInflight && 'bg-gradient-to-r from-[var(--color-nmf-violet)] via-[var(--color-nmf-violet-light)] to-[var(--color-nmf-violet)] bg-[length:200%_100%]',
          )}
          style={{
            width: `${progress * 100}%`,
            transition: 'width 600ms cubic-bezier(0.4, 0, 0.2, 1)',
            animation: isInflight ? 'nmf-toast-shimmer 2.4s linear infinite' : undefined,
          }}
        />
      </div>
      <style jsx>{`
        @keyframes nmf-toast-in {
          from { opacity: 0; transform: translateX(20px); }
          to   { opacity: 1; transform: translateX(0); }
        }
        @keyframes nmf-toast-shimmer {
          0%   { background-position: 0% 50%; }
          100% { background-position: 200% 50%; }
        }
      `}</style>
    </div>
  );
}
