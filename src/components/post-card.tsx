'use client';

import { useState } from 'react';
import { Send, Check, Copy, AlertCircle, Calendar as CalendarIcon, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PillarTag, FormatTag } from '@/components/tags';
import { buildClaudePrompt, frenchDate, isToday, isPast } from '@/lib/calendrier';
import { sendToClaudeCode } from '@/lib/bridge';
import type { CarouselStyle } from '@/lib/idea-bridge';
import type { Post } from '@/lib/types';
import { cn } from '@/lib/utils';
import { StylePickerDialog } from '@/components/style-picker-dialog';

type Status = 'idle' | 'sent' | 'bridge-down' | 'error';

export function PostCard({ post }: { post: Post }) {
  const [status, setStatus] = useState<Status>('idle');
  const [copied, setCopied] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const today = isToday(post);
  const past = isPast(post);

  // Ouvre le sélecteur de style — la vraie soumission se fait dans onConfirm
  const send = () => setPickerOpen(true);

  const confirmStyle = async (style: CarouselStyle) => {
    setPickerOpen(false);
    const result = await sendToClaudeCode(post, style);
    if (result.kind === 'sent') setStatus('sent');
    else if (result.kind === 'bridge-down') setStatus('bridge-down');
    else setStatus('error');
    setTimeout(() => setStatus('idle'), 3000);
  };

  const copyOnly = async (e: React.MouseEvent) => {
    e.stopPropagation();
    await navigator.clipboard.writeText(buildClaudePrompt(post));
    setCopied(true);
    setTimeout(() => setCopied(false), 2400);
  };

  const sendLabel = () => {
    if (status === 'sent') return <><Check className="h-3.5 w-3.5" /> Queue OK · /next</>;
    if (status === 'bridge-down') return <><AlertCircle className="h-3.5 w-3.5" /> Bridge offline</>;
    if (status === 'error') return <><AlertCircle className="h-3.5 w-3.5" /> Erreur</>;
    return <><Send className="h-3.5 w-3.5" /> Envoyer à Claude Code</>;
  };

  return (
    <article
      className={cn(
        'group relative flex h-full flex-col gap-3 rounded-2xl border bg-card p-5 transition-all',
        today
          ? 'border-[var(--color-nmf-violet)] shadow-[0_8px_32px_-12px_rgba(123,79,224,0.25)]'
          : 'border-border hover:border-[var(--color-nmf-violet)]/40 hover:-translate-y-0.5 hover:shadow-md',
        past && 'opacity-60'
      )}
    >
      {today && (
        <span className="absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-[var(--color-nmf-violet)] px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.18em] text-white">
          <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
          Aujourd&apos;hui
        </span>
      )}
      <header className="flex items-center justify-between text-[10px] uppercase tracking-[0.15em] text-muted-foreground">
        <span className="font-mono font-medium text-foreground/80">#{post.id} · {post.week}</span>
        <span className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <CalendarIcon className="h-3 w-3" />
            <span className="font-medium text-[var(--color-nmf-violet)]">{post.day.slice(0, 3)}</span>
            {' '}{frenchDate(post.date)}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {post.time}
          </span>
        </span>
      </header>
      <h3 className="font-display text-lg font-bold leading-tight tracking-tight text-foreground">
        {post.hook}
      </h3>
      <p className="text-[13px] leading-relaxed text-muted-foreground line-clamp-3">
        {post.description}
      </p>
      <div className="mt-auto flex flex-wrap gap-1.5 pt-1">
        <FormatTag format={post.format} />
        <PillarTag pillar={post.pillar} />
      </div>
      {post.isCarousel && (
        <div className="mt-2 flex items-center gap-2">
          <Button
            size="sm"
            onClick={send}
            className={cn(
              'h-9 flex-1 justify-start gap-2 rounded-lg font-medium uppercase tracking-[0.12em] text-[11px]',
              status === 'sent' && 'bg-[var(--color-phase-autorite)] hover:bg-[var(--color-phase-autorite)]',
              status === 'bridge-down' && 'bg-[var(--color-pillar-education)] hover:bg-[var(--color-pillar-education)]',
              status === 'error' && 'bg-[var(--color-phase-conversion)] hover:bg-[var(--color-phase-conversion)]',
              status === 'idle' && 'bg-[var(--color-nmf-violet)] hover:bg-[var(--color-nmf-violet)]/90'
            )}
          >
            {past && status === 'idle' ? <><Send className="h-3.5 w-3.5" /> Regénérer</> : sendLabel()}
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={copyOnly}
            className="h-9 w-9 shrink-0 rounded-lg p-0"
            title="Copier le prompt seul"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-[var(--color-phase-autorite)]" /> : <Copy className="h-3.5 w-3.5" />}
          </Button>
        </div>
      )}
      {past && (
        <div className="mt-1 text-[9px] font-medium uppercase tracking-[0.18em] text-[var(--color-phase-autorite)]">
          ✓ Date passée
        </div>
      )}

      <StylePickerDialog
        open={pickerOpen}
        hook={post.hook}
        onClose={() => setPickerOpen(false)}
        onConfirm={confirmStyle}
      />
    </article>
  );
}
