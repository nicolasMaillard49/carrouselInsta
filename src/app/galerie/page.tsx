import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import Link from 'next/link';
import { ExternalLink, Sparkles, Pencil } from 'lucide-react';
import { Card } from '@/components/ui/card';
import type { Carousel } from '@/lib/types';

export const metadata = {
  title: 'Galerie — NMF Agence',
};

function scanCarousels(): Carousel[] {
  const dir = join(process.cwd(), 'public', 'carousels');
  let files: string[];
  try {
    files = readdirSync(dir).filter(f => f.endsWith('.html'));
  } catch {
    return [];
  }

  return files
    .map<Carousel | null>(file => {
      const name = file.replace(/\.html$/, '');
      const m = name.match(/^(\d{4}-\d{2}-\d{2})-(.+)$/);
      if (!m) return null;
      const date = m[1];
      let rest = m[2];

      let style: 'light' | 'dark' = 'light';
      let tag: string | undefined;
      const parts = rest.split('.');
      const slugParts: string[] = [];
      for (const p of parts) {
        if (p === 'dark') style = 'dark';
        else if (slugParts.length === 0) slugParts.push(p);
        else tag = p;
      }
      const slug = slugParts[0];

      const html = readFileSync(join(dir, file), 'utf8');
      let title = (html.match(/<title>([^<]+)<\/title>/i)?.[1] ?? '').trim();
      if (!title || /^carousel\b/i.test(title)) {
        title = slug.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
      }
      return { file, title, date, style, tag };
    })
    .filter((c): c is Carousel => Boolean(c))
    .sort((a, b) => b.date.localeCompare(a.date));
}

export default function GaleriePage() {
  const carousels = scanCarousels();

  return (
    <div className="px-6 py-10 md:px-12 md:py-14">
      <header className="max-w-5xl">
        <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.25em] text-[var(--color-nmf-violet)]">
          <span className="inline-block h-px w-8 bg-[var(--color-nmf-violet)]" />
          Galerie · carousels produits
        </div>
        <h1 className="mt-5 font-display text-5xl font-bold leading-[1.02] tracking-tight md:text-7xl">
          Tous mes <span className="italic font-normal text-[var(--color-nmf-violet)]">carousels</span>.
        </h1>
        <p className="mt-6 max-w-2xl text-base leading-relaxed text-muted-foreground md:text-lg">
          {carousels.length === 0
            ? "Aucun carousel produit pour le moment. Demande à Claude de t'en générer un — il sera automatiquement listé ici."
            : `${carousels.length} carousel${carousels.length > 1 ? 's' : ''} HTML autonome${carousels.length > 1 ? 's' : ''}, viewer interactif et export PNG intégré.`}
        </p>
      </header>

      {carousels.length === 0 ? (
        <Card className="mt-12 flex flex-col items-center justify-center gap-6 p-16 text-center">
          <div className="grid h-20 w-20 place-items-center rounded-full bg-[var(--color-nmf-violet)]/10 text-[var(--color-nmf-violet)]">
            <Sparkles className="h-8 w-8" />
          </div>
          <div>
            <h2 className="font-display text-2xl font-bold italic">Aucun carousel pour le moment</h2>
            <p className="mt-2 max-w-md text-sm text-muted-foreground">
              Va dans le calendrier, choisis un carousel à produire, copie le prompt et colle-le dans une session Claude.
            </p>
          </div>
          <Link
            href="/calendrier"
            className="inline-flex items-center gap-2 rounded-full bg-[var(--color-nmf-violet)] px-5 py-2.5 text-[11px] font-medium uppercase tracking-[0.18em] text-white transition-all hover:bg-[var(--color-nmf-violet)]/90"
          >
            Ouvrir le calendrier →
          </Link>
          <code className="rounded-md bg-[var(--color-nmf-violet-bg)] px-3 py-2 font-mono text-[11px] text-[var(--color-nmf-violet)]">
            public/carousels/YYYY-MM-DD-slug.html
          </code>
        </Card>
      ) : (
        <div className="mt-12 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {carousels.map(c => (
            <article
              key={c.file}
              className="group relative overflow-hidden rounded-2xl border border-border bg-card transition-all hover:-translate-y-0.5 hover:border-[var(--color-nmf-violet)]/40 hover:shadow-lg"
            >
              <Link
                href={`/edit/${encodeURIComponent(c.file)}`}
                className="block"
              >
                <div className={`aspect-[4/5] relative overflow-hidden ${c.style === 'dark' ? 'bg-[var(--color-nmf-dark)]' : 'bg-[var(--color-nmf-beige)]'}`}>
                  <iframe
                    src={`/carousels/${c.file}?preview=1`}
                    className="absolute inset-0 h-full w-full border-0"
                    style={{ pointerEvents: 'none' }}
                    loading="lazy"
                    title={c.title}
                  />
                  <div className={`pointer-events-none absolute left-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-black/40 px-2 py-0.5 text-[9px] font-medium uppercase tracking-[0.18em] text-white backdrop-blur-sm`}>
                    NMF · {c.date.slice(8, 10)}/{c.date.slice(5, 7)}
                  </div>
                  <ExternalLink className={`absolute right-3 top-3 z-10 h-4 w-4 rounded-full bg-white/90 p-0.5 opacity-0 shadow-sm transition-opacity group-hover:opacity-100 text-foreground`} />
                  {/* Voile au hover pour subtile interaction visuelle */}
                  <div className="pointer-events-none absolute inset-0 bg-[var(--color-nmf-violet)]/0 transition-colors group-hover:bg-[var(--color-nmf-violet)]/8" />
                </div>
                <div className="p-5 pb-3">
                  <div className="text-[10px] uppercase tracking-[0.2em] text-[var(--color-nmf-violet)]">
                    {c.date}
                  </div>
                  <h3 className="mt-2 font-display text-lg font-bold leading-tight tracking-tight">{c.title}</h3>
                  {c.tag && (
                    <div className="mt-3 inline-block rounded-full bg-muted px-2 py-0.5 text-[10px] uppercase tracking-[0.15em] text-muted-foreground">
                      {c.tag}
                    </div>
                  )}
                </div>
              </Link>
              <div className="flex items-center gap-2 px-5 pb-5">
                <Link
                  href={`/edit/${encodeURIComponent(c.file)}`}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md bg-[var(--color-nmf-violet)] px-3 py-2 text-[11px] font-medium uppercase tracking-[0.15em] text-white transition hover:bg-[var(--color-nmf-violet)]/90"
                >
                  <Pencil className="h-3 w-3" /> Éditer
                </Link>
                <a
                  href={`/carousels/${c.file}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-2 text-[11px] font-medium uppercase tracking-[0.15em] text-foreground hover:bg-muted"
                >
                  Viewer <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </article>
          ))}
        </div>
      )}

      <footer className="mt-16 border-t border-border pt-8 text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
        NMF Agence Web · @nmf.agence · Bordeaux · Nîmes
      </footer>
    </div>
  );
}
