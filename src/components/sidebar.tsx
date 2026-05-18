'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { LayoutDashboard, Calendar, Images, TrendingUp, Sparkles, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useNotifications } from '@/components/notification-center';
import { IdeaDialog } from '@/components/idea-dialog';

const NAV_ITEMS = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard, hint: "Aujourd'hui" },
  { href: '/calendrier', label: 'Calendrier', icon: Calendar, hint: '12 semaines' },
  { href: '/galerie', label: 'Galerie', icon: Images, hint: 'Produits' },
  { href: '/kpis', label: 'KPIs', icon: TrendingUp, hint: 'Suivi mensuel' },
];

const SIDEBAR_W_FULL = '18rem';     // 288px
const SIDEBAR_W_COLLAPSED = '4rem'; // 64px
const STORAGE_KEY = 'nmf:sidebar:collapsed';

export function Sidebar() {
  const pathname = usePathname();
  const { unreadGalerie, bridgeOnline } = useNotifications();
  const [collapsed, setCollapsed] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [ideaOpen, setIdeaOpen] = useState(false);

  useEffect(() => {
    setCollapsed(localStorage.getItem(STORAGE_KEY) === '1');
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    // Sync la CSS var pour que <main> ajuste sa margin
    const w = window.matchMedia('(min-width: 768px)').matches
      ? (collapsed ? SIDEBAR_W_COLLAPSED : SIDEBAR_W_FULL)
      : '0px';
    document.documentElement.style.setProperty('--sidebar-w', w);
    const onResize = () => {
      const ww = window.matchMedia('(min-width: 768px)').matches
        ? (collapsed ? SIDEBAR_W_COLLAPSED : SIDEBAR_W_FULL)
        : '0px';
      document.documentElement.style.setProperty('--sidebar-w', ww);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [collapsed, hydrated]);

  const toggle = () => {
    const next = !collapsed;
    setCollapsed(next);
    try { localStorage.setItem(STORAGE_KEY, next ? '1' : '0'); } catch {}
  };

  return (
    <aside
      className="fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-200 md:flex"
      style={{ width: collapsed ? SIDEBAR_W_COLLAPSED : SIDEBAR_W_FULL }}
    >
      {/* Header logo */}
      <div className={cn('pt-8 pb-6 transition-all', collapsed ? 'px-3' : 'px-7')}>
        <div className={cn('flex items-center gap-3', collapsed && 'justify-center')}>
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-sidebar-border bg-sidebar-accent font-bold text-sidebar-accent-foreground tracking-wide">
            N
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <div className="font-display text-lg text-white">NMF <span className="italic font-normal text-[var(--color-nmf-violet-light)]">Agence</span></div>
              <div className="text-[10px] uppercase tracking-[0.2em] text-sidebar-foreground/55">Carousels Insta</div>
            </div>
          )}
        </div>
      </div>

      {/* Nav */}
      <nav className={cn('flex-1 pb-6 transition-all', collapsed ? 'px-2' : 'px-4')}>
        {/* CTA "+ Nouvelle idée" */}
        <div className={cn('pb-3', collapsed ? 'pt-4' : 'pt-2')}>
          <button
            onClick={() => setIdeaOpen(true)}
            title={collapsed ? 'Nouvelle idée' : undefined}
            className={cn(
              'group flex w-full items-center gap-2.5 rounded-xl bg-[var(--color-nmf-violet)] text-sm font-medium text-white shadow-[0_4px_18px_-4px_rgba(123,79,224,0.55)] transition-all hover:bg-[var(--color-nmf-violet)]/90 hover:shadow-[0_6px_22px_-4px_rgba(123,79,224,0.65)]',
              collapsed ? 'justify-center px-2 py-2.5' : 'px-3.5 py-2.5',
            )}
          >
            <Plus className="h-4 w-4 shrink-0" />
            {!collapsed && (
              <>
                <span className="flex-1 text-left">Nouvelle idée</span>
                <span className="text-[10px] uppercase tracking-[0.15em] text-white/70">Brainstorm</span>
              </>
            )}
          </button>
        </div>

        {!collapsed && (
          <div className="px-3 pb-2 pt-2 text-[10px] uppercase tracking-[0.2em] text-sidebar-foreground/45">
            Navigation
          </div>
        )}
        <ul className={cn('space-y-1', collapsed && 'pt-4')}>
          {NAV_ITEMS.map(({ href, label, icon: Icon, hint }) => {
            const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
            const showBadge = href === '/galerie' && unreadGalerie > 0;
            return (
              <li key={href}>
                <Link
                  href={href}
                  title={collapsed ? label : undefined}
                  className={cn(
                    'group relative flex items-center gap-3 rounded-xl text-sm transition-all',
                    collapsed ? 'justify-center px-2 py-2.5' : 'px-3 py-2.5',
                    active
                      ? 'bg-[var(--color-nmf-violet)]/12 text-white ring-1 ring-[var(--color-nmf-violet)]/30'
                      : 'text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-white'
                  )}
                >
                  <Icon className={cn('h-4 w-4 shrink-0', active && 'text-[var(--color-nmf-violet-light)]')} />
                  {!collapsed && (
                    <>
                      <span className="flex-1 font-medium">{label}</span>
                      {showBadge ? (
                        <span className="inline-flex min-w-[20px] items-center justify-center rounded-full bg-[var(--color-nmf-violet)] px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white">
                          {unreadGalerie}
                        </span>
                      ) : (
                        <span className="text-[10px] uppercase tracking-[0.15em] text-sidebar-foreground/40">{hint}</span>
                      )}
                    </>
                  )}
                  {collapsed && showBadge && (
                    <span className="absolute -right-0.5 -top-0.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--color-nmf-violet)] px-1 text-[9px] font-semibold leading-none text-white">
                      {unreadGalerie}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>

        {!collapsed && (
          <div className="mt-8 rounded-xl border border-sidebar-border bg-[var(--color-nmf-violet)]/8 p-4">
            <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-[var(--color-nmf-violet-light)]">
              <Sparkles className="h-3 w-3" />
              Astuce
            </div>
            <p className="mt-2 text-xs leading-relaxed text-sidebar-foreground/75">
              Sur chaque carousel, clique <strong className="text-white">« Envoyer à Claude »</strong> — le prompt part dans le bridge et tu tapes <strong className="text-white">/next</strong> dans Claude Code pour qu'il génère.
            </p>
          </div>
        )}
      </nav>

      {/* Toggle bouton */}
      <button
        onClick={toggle}
        className="mx-3 mb-3 inline-flex items-center justify-center gap-1.5 rounded-lg border border-sidebar-border bg-sidebar-accent/50 py-2 text-[10px] font-medium uppercase tracking-[0.15em] text-sidebar-foreground/70 transition hover:bg-sidebar-accent hover:text-white"
        title={collapsed ? 'Déplier la sidebar' : 'Plier la sidebar'}
      >
        {collapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <><ChevronLeft className="h-3.5 w-3.5" /> Plier</>}
      </button>

      {/* Footer */}
      <footer className={cn('border-t border-sidebar-border py-5 text-[10px] uppercase tracking-[0.2em] text-sidebar-foreground/45 transition-all', collapsed ? 'px-3 text-center' : 'px-7')}>
        <div className={cn('flex items-center gap-2', collapsed && 'justify-center')}>
          <span
            className={cn(
              'inline-block h-1.5 w-1.5 rounded-full',
              bridgeOnline ? 'bg-[var(--color-phase-autorite)]' : 'bg-[var(--color-pillar-education)]'
            )}
            title={bridgeOnline ? 'Bridge en ligne' : 'Bridge offline'}
          />
          {!collapsed && 'NMF Agence Web'}
        </div>
        {!collapsed && <div className="mt-1">Bordeaux · Nîmes</div>}
      </footer>

      <IdeaDialog open={ideaOpen} onClose={() => setIdeaOpen(false)} />
    </aside>
  );
}
