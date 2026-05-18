import data from '@/data/calendrier.json';
import type { CalendrierData, Post, PhaseName, PillarName } from './types';

export const calendrier = data as CalendrierData;

export const TODAY_ISO = (() => {
  // Allow overriding via env for development, default to system date
  if (typeof process !== 'undefined' && process.env.NEXT_PUBLIC_TODAY) {
    return process.env.NEXT_PUBLIC_TODAY;
  }
  return new Date().toISOString().slice(0, 10);
})();

export function isToday(p: Post): boolean {
  return p.date === TODAY_ISO;
}

export function isPast(p: Post): boolean {
  return p.date < TODAY_ISO;
}

export function isFuture(p: Post): boolean {
  return p.date > TODAY_ISO;
}

export function todaysPosts(): Post[] {
  return calendrier.posts.filter(isToday);
}

export function upcomingPosts(limit = 5): Post[] {
  return calendrier.posts.filter(isFuture).slice(0, limit);
}

export function pastPosts(): Post[] {
  return calendrier.posts.filter(isPast);
}

export function nextCarousel(): Post | undefined {
  return calendrier.posts.find(p => p.isCarousel && !isPast(p) && !isToday(p));
}

export function postsByPhase(phase: PhaseName): Post[] {
  return calendrier.posts.filter(p => p.phase === phase);
}

const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const DAYS_FULL = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];

export function frenchDate(iso: string, opts: { withYear?: boolean; full?: boolean } = {}): string {
  const [y, m, d] = iso.split('-');
  const month = opts.full ? new Date(iso).toLocaleDateString('fr-FR', { month: 'long' }) : MONTHS[parseInt(m) - 1];
  let result = `${parseInt(d)} ${month}`;
  if (opts.withYear) result += ` ${y}`;
  return result;
}

export function dayOfWeek(iso: string): string {
  return DAYS_FULL[new Date(iso).getUTCDay()];
}

const PHASE_COLOR: Record<PhaseName, string> = {
  'LANCEMENT': 'nmf-violet',
  'AUTORITÉ': 'phase-autorite',
  'CONVERSION': 'phase-conversion',
};

const PILLAR_COLOR: Record<PillarName, string> = {
  'MANIFESTE': 'pillar-manifeste',
  'OFFRE': 'pillar-offre',
  'PREUVE': 'pillar-preuve',
  'ÉDUCATION': 'pillar-education',
  'COULISSES': 'pillar-coulisses',
};

export function phaseColor(phase: PhaseName): string {
  return PHASE_COLOR[phase] ?? 'nmf-mut';
}

export function pillarColor(pillar: PillarName): string {
  return PILLAR_COLOR[pillar] ?? 'nmf-mut';
}

export function buildClaudePrompt(post: Post): string {
  return `Crée un carousel Instagram NMF sur "${post.hook}" — ${post.format}, phase ${post.phase}, pilier ${post.pillar}.

Angle : ${post.description}

CTA final : ${post.cta}

Inclus le script d'export PNG via <script src="/assets/export-png.js"></script>.
Date prévue : ${frenchDate(post.date)} ${post.time}.

Sauvegarde-le dans public/carousels/${post.date}-<slug>.html (slug à partir du hook).`;
}

export function progressByPhase() {
  return calendrier.phases.map(phase => {
    const posts = postsByPhase(phase.name);
    const done = posts.filter(isPast).length;
    return {
      phase: phase.name,
      total: posts.length,
      done,
      progress: posts.length === 0 ? 0 : Math.round((done / posts.length) * 100),
      weeks: phase.weeks,
      objective: phase.objective,
      kpi: phase.kpi,
    };
  });
}
