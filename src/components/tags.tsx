import { cn } from '@/lib/utils';
import type { PhaseName, PillarName } from '@/lib/types';

const PHASE_STYLE: Record<PhaseName, string> = {
  'LANCEMENT': 'bg-[var(--color-nmf-violet)]/10 text-[var(--color-nmf-violet)] ring-1 ring-[var(--color-nmf-violet)]/25',
  'AUTORITÉ': 'bg-[var(--color-phase-autorite)]/10 text-[var(--color-phase-autorite)] ring-1 ring-[var(--color-phase-autorite)]/25',
  'CONVERSION': 'bg-[var(--color-phase-conversion)]/10 text-[var(--color-phase-conversion)] ring-1 ring-[var(--color-phase-conversion)]/25',
};

const PILLAR_STYLE: Record<PillarName, string> = {
  'MANIFESTE': 'text-[var(--color-pillar-manifeste)] ring-[var(--color-pillar-manifeste)]/25',
  'OFFRE': 'text-[var(--color-pillar-offre)] ring-[var(--color-pillar-offre)]/25',
  'PREUVE': 'text-[var(--color-pillar-preuve)] ring-[var(--color-pillar-preuve)]/25',
  'ÉDUCATION': 'text-[var(--color-pillar-education)] ring-[var(--color-pillar-education)]/25',
  'COULISSES': 'text-[var(--color-pillar-coulisses)] ring-[var(--color-pillar-coulisses)]/25',
};

export function PhaseTag({ phase, className }: { phase: PhaseName; className?: string }) {
  return (
    <span className={cn('inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.15em]', PHASE_STYLE[phase], className)}>
      {phase}
    </span>
  );
}

export function PillarTag({ pillar, className }: { pillar: PillarName; className?: string }) {
  return (
    <span className={cn('inline-flex items-center rounded-full bg-white px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.15em] ring-1', PILLAR_STYLE[pillar], className)}>
      {pillar}
    </span>
  );
}

export function FormatTag({ format, className }: { format: string; className?: string }) {
  return (
    <span className={cn('inline-flex items-center rounded-full bg-[var(--color-nmf-violet-bg)] px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.15em] text-[var(--color-nmf-violet)] ring-1 ring-[var(--color-nmf-violet)]/20', className)}>
      {format}
    </span>
  );
}
