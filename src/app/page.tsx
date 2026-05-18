import Link from 'next/link';
import { ArrowRight, Sparkles, Calendar, Images } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { PostCard } from '@/components/post-card';
import { PhaseTag, PillarTag, FormatTag } from '@/components/tags';
import { CopyPromptButton } from '@/components/copy-prompt-button';
import {
  calendrier,
  todaysPosts,
  upcomingPosts,
  nextCarousel,
  progressByPhase,
  pastPosts,
  TODAY_ISO,
  frenchDate,
  dayOfWeek,
} from '@/lib/calendrier';

export default function DashboardPage() {
  const today = todaysPosts();
  const upcoming = upcomingPosts(3);
  const next = nextCarousel();
  const phases = progressByPhase();
  const done = pastPosts().length;
  const todayFr = frenchDate(TODAY_ISO, { withYear: true });
  const todayDayName = dayOfWeek(TODAY_ISO);

  return (
    <div className="px-6 py-10 md:px-12 md:py-14">
      <header className="max-w-5xl">
        <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.25em] text-[var(--color-nmf-violet)]">
          <span className="inline-block h-px w-8 bg-[var(--color-nmf-violet)]" />
          {todayDayName} {todayFr}
        </div>
        <h1 className="mt-5 font-display text-5xl font-bold leading-[1.02] tracking-tight md:text-7xl">
          Bonjour. <span className="italic font-normal text-[var(--color-nmf-violet)]">Dashboard</span> NMF.
        </h1>
        <p className="mt-6 max-w-2xl text-base leading-relaxed text-muted-foreground md:text-lg">
          Plan éditorial Instagram : {calendrier.meta.totalPosts} posts répartis sur 12 semaines,
          dont {calendrier.meta.totalCarousels} carousels à produire. {done} {done > 1 ? 'sont déjà passés' : 'est déjà passé'}.
        </p>
      </header>

      {today.length > 0 && (
        <section className="mt-12">
          <div className="mb-4 flex items-center gap-2 text-[11px] uppercase tracking-[0.25em] text-foreground/60">
            <Sparkles className="h-3.5 w-3.5 text-[var(--color-nmf-violet)]" />
            Au programme aujourd&apos;hui
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {today.map(post => (<PostCard key={post.id} post={post} />))}
          </div>
        </section>
      )}

      {next && (
        <section className="mt-12">
          <Card className="overflow-hidden border-[var(--color-nmf-violet)]/25 bg-gradient-to-br from-[var(--color-nmf-violet)]/8 via-card to-card p-0">
            <div className="grid gap-6 p-8 md:grid-cols-[1fr_auto] md:items-center md:gap-12 md:p-12">
              <div>
                <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.25em] text-[var(--color-nmf-violet)]">
                  Prochain carousel à produire
                </div>
                <h2 className="mt-3 font-display text-3xl font-bold leading-tight tracking-tight md:text-5xl">
                  {next.hook}
                </h2>
                <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground md:text-base">
                  {next.description}
                </p>
                <div className="mt-5 flex flex-wrap gap-1.5">
                  <PhaseTag phase={next.phase} />
                  <FormatTag format={next.format} />
                  <PillarTag pillar={next.pillar} />
                  <span className="inline-flex items-center rounded-full bg-white px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.15em] text-foreground/70 ring-1 ring-border">
                    {next.day} {frenchDate(next.date)} · {next.time}
                  </span>
                </div>
              </div>
              <div className="flex flex-col gap-3 md:items-end">
                <CopyPromptButton post={next} variant="hero" />
                <Link
                  href={`/calendrier#post-${next.id}`}
                  className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground transition-colors hover:text-[var(--color-nmf-violet)]"
                >
                  Voir dans le calendrier →
                </Link>
              </div>
            </div>
          </Card>
        </section>
      )}

      <section className="mt-12">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold tracking-tight">Progression par phase</h2>
          <Link
            href="/calendrier"
            className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-muted-foreground transition-colors hover:text-[var(--color-nmf-violet)]"
          >
            Tout le calendrier <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {phases.map(p => (
            <Card key={p.phase} className="p-6">
              <PhaseTag phase={p.phase} />
              <div className="mt-4 font-display text-2xl font-bold">{p.done}<span className="text-base font-normal text-muted-foreground"> / {p.total}</span></div>
              <div className="mt-1 text-[11px] uppercase tracking-[0.15em] text-muted-foreground">{p.weeks}</div>
              <Progress value={p.progress} className="mt-4 h-1.5" />
              <p className="mt-4 text-xs leading-relaxed text-muted-foreground">{p.objective}</p>
              <Separator className="my-4" />
              <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.15em]">
                <span className="text-muted-foreground">KPI prio</span>
                <span className="font-medium text-foreground">{p.kpi}</span>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {upcoming.length > 0 && (
        <section className="mt-12">
          <div className="mb-4 flex items-center gap-2 text-[11px] uppercase tracking-[0.25em] text-foreground/60">
            <Calendar className="h-3.5 w-3.5" />
            À venir
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {upcoming.map(post => (<PostCard key={post.id} post={post} />))}
          </div>
        </section>
      )}

      <section className="mt-14 grid gap-3 md:grid-cols-2">
        <Link
          href="/galerie"
          className="group flex items-center justify-between rounded-2xl border border-border bg-card p-6 transition-all hover:border-[var(--color-nmf-violet)]/40 hover:-translate-y-0.5 hover:shadow-md"
        >
          <div>
            <div className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground">Bibliothèque</div>
            <div className="mt-1 font-display text-xl font-bold">Galerie des carousels</div>
            <p className="mt-1 text-xs text-muted-foreground">Tous les carousels HTML produits</p>
          </div>
          <Images className="h-7 w-7 text-[var(--color-nmf-violet)] transition-transform group-hover:translate-x-1" />
        </Link>
        <Link
          href="/kpis"
          className="group flex items-center justify-between rounded-2xl border border-border bg-card p-6 transition-all hover:border-[var(--color-nmf-violet)]/40 hover:-translate-y-0.5 hover:shadow-md"
        >
          <div>
            <div className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground">Suivi</div>
            <div className="mt-1 font-display text-xl font-bold">KPIs mensuels</div>
            <p className="mt-1 text-xs text-muted-foreground">Followers · engagement · DM · clients</p>
          </div>
          <ArrowRight className="h-6 w-6 text-[var(--color-nmf-violet)] transition-transform group-hover:translate-x-1" />
        </Link>
      </section>

      <footer className="mt-16 border-t border-border pt-8 text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
        NMF Agence Web · @nmf.agence · Bordeaux · Nîmes
      </footer>
    </div>
  );
}
