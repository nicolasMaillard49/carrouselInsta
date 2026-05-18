'use client';

import { useState, useMemo } from 'react';
import { Filter } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { PostCard } from '@/components/post-card';
import { calendrier, postsByPhase } from '@/lib/calendrier';
import type { PhaseName, Post } from '@/lib/types';
import { cn } from '@/lib/utils';

type PhaseFilter = 'all' | PhaseName;
type FormatFilter = 'all' | 'carousel';

export function CalendrierClient() {
  const [phaseFilter, setPhaseFilter] = useState<PhaseFilter>('all');
  const [formatFilter, setFormatFilter] = useState<FormatFilter>('all');

  const phases = useMemo(() => {
    return calendrier.phases.filter(p => phaseFilter === 'all' || p.name === phaseFilter);
  }, [phaseFilter]);

  const filterPosts = (posts: Post[]) =>
    formatFilter === 'carousel' ? posts.filter(p => p.isCarousel) : posts;

  return (
    <div className="px-6 py-10 md:px-12 md:py-14">
      <header className="max-w-5xl">
        <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.25em] text-[var(--color-nmf-violet)]">
          <span className="inline-block h-px w-8 bg-[var(--color-nmf-violet)]" />
          Calendrier éditorial · 12 semaines
        </div>
        <h1 className="mt-5 font-display text-5xl font-bold leading-[1.02] tracking-tight md:text-7xl">
          Tout le <span className="italic font-normal text-[var(--color-nmf-violet)]">plan</span><br />de contenu.
        </h1>
        <p className="mt-6 max-w-2xl text-base leading-relaxed text-muted-foreground md:text-lg">
          {calendrier.meta.totalPosts} posts répartis sur 3 phases (Lancement · Autorité · Conversion). Rythme : 3 posts/semaine — Lundi 8h30 · Mercredi 12h30 · Vendredi 18h00.
        </p>
      </header>

      {/* Filters */}
      <div className="mt-10 flex flex-wrap items-center gap-2">
        <div className="mr-2 inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
          <Filter className="h-3 w-3" />
          Phase
        </div>
        {[
          { v: 'all' as const, l: 'Toutes' },
          { v: 'LANCEMENT' as const, l: 'Lancement' },
          { v: 'AUTORITÉ' as const, l: 'Autorité' },
          { v: 'CONVERSION' as const, l: 'Conversion' },
        ].map(opt => (
          <Button
            key={opt.v}
            size="sm"
            variant={phaseFilter === opt.v ? 'default' : 'outline'}
            onClick={() => setPhaseFilter(opt.v)}
            className={cn(
              'h-8 rounded-full px-3.5 text-[11px] uppercase tracking-[0.15em]',
              phaseFilter === opt.v && 'bg-[var(--color-nmf-violet)] hover:bg-[var(--color-nmf-violet)]/90'
            )}
          >
            {opt.l}
          </Button>
        ))}
        <Separator orientation="vertical" className="mx-2 h-6" />
        <Button
          size="sm"
          variant={formatFilter === 'carousel' ? 'default' : 'outline'}
          onClick={() => setFormatFilter(formatFilter === 'carousel' ? 'all' : 'carousel')}
          className={cn(
            'h-8 rounded-full px-3.5 text-[11px] uppercase tracking-[0.15em]',
            formatFilter === 'carousel' && 'bg-foreground text-background hover:bg-foreground/90'
          )}
        >
          {formatFilter === 'carousel' ? '✓ ' : ''}Carousels uniquement
        </Button>
      </div>

      {/* Phases */}
      <div className="mt-12 space-y-16">
        {phases.map(phase => {
          const allPosts = postsByPhase(phase.name);
          const posts = filterPosts(allPosts);
          if (posts.length === 0) return null;

          const byWeek: Record<string, Post[]> = {};
          posts.forEach(p => { (byWeek[p.week] = byWeek[p.week] || []).push(p); });

          return (
            <section key={phase.name}>
              <div className="mb-6 flex items-baseline justify-between gap-6 border-b-2 border-foreground pb-4">
                <h2 className="font-display text-3xl font-bold tracking-tight md:text-5xl">
                  {phase.name}
                </h2>
                <div className="hidden text-right md:block">
                  <div className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">{phase.weeks}</div>
                  <div className="mt-0.5 max-w-md text-sm text-muted-foreground">{phase.objective}</div>
                </div>
              </div>
              {Object.entries(byWeek).map(([week, weekPosts]) => (
                <div key={week} className="mb-8">
                  <div className="mb-3 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                    Semaine {week.replace('S', '')}
                  </div>
                  <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {weekPosts.map(p => (
                      <div key={p.id} id={`post-${p.id}`}>
                        <PostCard post={p} />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </section>
          );
        })}
      </div>

      <footer className="mt-16 border-t border-border pt-8 text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
        NMF Agence Web · @nmf.agence · Bordeaux · Nîmes
      </footer>
    </div>
  );
}
