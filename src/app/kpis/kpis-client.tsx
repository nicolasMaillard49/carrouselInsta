'use client';

import { useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Target, TrendingUp } from 'lucide-react';
import { calendrier } from '@/lib/calendrier';
import { cn } from '@/lib/utils';

type Values = Record<string, { m1: string; m2: string; m3: string }>;
const STORAGE_KEY = 'nmf-kpis-v1';

export function KpisClient() {
  const [values, setValues] = useState<Values>({});
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) setValues(JSON.parse(saved));
    } catch {}
    setHydrated(true);
  }, []);

  const update = (indicator: string, month: 'm1' | 'm2' | 'm3', value: string) => {
    setValues(prev => {
      const next = {
        ...prev,
        [indicator]: { ...(prev[indicator] || { m1: '', m2: '', m3: '' }), [month]: value },
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  };

  return (
    <div className="px-6 py-10 md:px-12 md:py-14">
      <header className="max-w-5xl">
        <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.25em] text-[var(--color-nmf-violet)]">
          <span className="inline-block h-px w-8 bg-[var(--color-nmf-violet)]" />
          Dashboard KPIs · suivi mensuel
        </div>
        <h1 className="mt-5 font-display text-5xl font-bold leading-[1.02] tracking-tight md:text-7xl">
          Mesurer ce qui <span className="italic font-normal text-[var(--color-nmf-violet)]">compte</span>.
        </h1>
        <p className="mt-6 max-w-2xl text-base leading-relaxed text-muted-foreground md:text-lg">
          9 indicateurs à remplir chaque fin de mois. Objectifs fixés pour la fin du mois 3. Données stockées localement dans ton navigateur (rien n&apos;est envoyé sur internet).
        </p>
      </header>

      <div className="mt-12 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {calendrier.kpis.map(k => {
          const objective = parseFloat(k.objective) || 0;
          const v = values[k.indicator] || { m1: '', m2: '', m3: '' };
          const current = parseFloat(v.m3 || v.m2 || v.m1 || '0') || 0;
          const progress = objective > 0 ? Math.min(100, Math.round((current / objective) * 100)) : 0;

          return (
            <Card key={k.indicator} className="p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1">
                  <div className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">{k.indicator}</div>
                </div>
                <div className="inline-flex items-center gap-1 rounded-full bg-[var(--color-nmf-violet-bg)] px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.15em] text-[var(--color-nmf-violet)]">
                  <Target className="h-3 w-3" />
                  {k.objective}
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="font-display text-3xl font-bold">{current || '—'}</span>
                <span className="text-[11px] uppercase tracking-[0.15em] text-muted-foreground">/ {objective}</span>
              </div>
              <Progress value={progress} className={cn('mt-3 h-1.5', progress >= 100 && '[&>div]:bg-[var(--color-phase-autorite)]')} />
              <Separator className="my-4" />
              <div className="grid grid-cols-3 gap-2">
                {(['m1', 'm2', 'm3'] as const).map((m, i) => (
                  <div key={m}>
                    <Label className="text-[9px] uppercase tracking-[0.15em] text-muted-foreground">Mois {i + 1}</Label>
                    <Input
                      type="number"
                      min="0"
                      value={hydrated ? v[m] : ''}
                      onChange={e => update(k.indicator, m, e.target.value)}
                      className="mt-1 h-8 text-sm font-medium"
                      placeholder="0"
                    />
                  </div>
                ))}
              </div>
            </Card>
          );
        })}
      </div>

      <Card className="mt-10 p-8">
        <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.2em] text-[var(--color-nmf-violet)]">
          <TrendingUp className="h-4 w-4" />
          Plan de stories type · hebdomadaire
        </div>
        <h2 className="mt-3 font-display text-2xl font-bold tracking-tight">Au-delà des posts</h2>
        <p className="mt-2 text-sm text-muted-foreground max-w-2xl">
          5 à 10 stories par semaine. Mix : repost post du jour · BTS projet · poll ou question · témoignage · moment perso.
        </p>
        <div className="mt-6 grid gap-3 md:grid-cols-2">
          {calendrier.stories.slice(0, 8).map((s, i) => (
            <div key={i} className="rounded-lg border border-border bg-muted/30 px-4 py-3">
              <div className="flex items-center justify-between gap-3">
                <div className="text-[10px] uppercase tracking-[0.18em] font-medium text-[var(--color-nmf-violet)]">{s.day} · {s.type}</div>
                <div className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground">{s.tool}</div>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-foreground/80">{s.content}</p>
              <p className="mt-1 text-[10px] uppercase tracking-[0.12em] text-muted-foreground">→ {s.goal}</p>
            </div>
          ))}
        </div>
      </Card>

      <Card className="mt-6 p-8">
        <div className="text-[11px] uppercase tracking-[0.2em] text-[var(--color-nmf-violet)]">Banque hashtags</div>
        <h2 className="mt-3 font-display text-2xl font-bold tracking-tight">12 hashtags par post</h2>
        <p className="mt-2 text-sm text-muted-foreground max-w-2xl">
          Combinaison type : 3 larges + 4 moyens + 4 nichés + 1 marque.
        </p>
        <div className="mt-6 space-y-3">
          {calendrier.hashtags.map((h, i) => (
            <div key={i} className="rounded-lg border border-border bg-muted/20 px-4 py-3">
              <div className="flex items-center justify-between gap-3">
                <div className="text-[11px] uppercase tracking-[0.15em] font-medium text-foreground">{h.level}</div>
                <div className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground">{h.usage}</div>
              </div>
              <p className="mt-2 font-mono text-xs leading-relaxed text-[var(--color-nmf-violet)]">{h.tags}</p>
            </div>
          ))}
        </div>
      </Card>

      <footer className="mt-16 border-t border-border pt-8 text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
        NMF Agence Web · @nmf.agence · Bordeaux · Nîmes
      </footer>
    </div>
  );
}
