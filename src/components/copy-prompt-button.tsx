'use client';

import { useState } from 'react';
import { Send, Check, Copy, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { buildClaudePrompt } from '@/lib/calendrier';
import { sendToClaudeCode } from '@/lib/bridge';
import type { Post } from '@/lib/types';
import { cn } from '@/lib/utils';

type Status = 'idle' | 'sent' | 'bridge-down' | 'error';

export function CopyPromptButton({
  post,
  variant = 'default',
}: {
  post: Post;
  variant?: 'default' | 'hero';
}) {
  const [status, setStatus] = useState<Status>('idle');
  const [copied, setCopied] = useState(false);

  const send = async () => {
    const result = await sendToClaudeCode(post);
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

  const isHero = variant === 'hero';

  const sendButtonLabel = () => {
    if (status === 'sent') return <><Check className={isHero ? 'h-4 w-4' : 'h-3.5 w-3.5'} /> Queue OK · tape /next</>;
    if (status === 'bridge-down') return <><AlertCircle className={isHero ? 'h-4 w-4' : 'h-3.5 w-3.5'} /> Bridge offline · copié</>;
    if (status === 'error') return <><AlertCircle className={isHero ? 'h-4 w-4' : 'h-3.5 w-3.5'} /> Erreur</>;
    return <><Send className={isHero ? 'h-4 w-4' : 'h-3.5 w-3.5'} /> Envoyer à Claude Code</>;
  };

  return (
    <div className={cn('flex items-center gap-2', isHero && 'flex-wrap justify-end')}>
      <Button
        onClick={send}
        size={isHero ? 'lg' : 'default'}
        className={cn(
          'gap-2 rounded-xl font-medium uppercase tracking-[0.15em]',
          isHero ? 'h-12 px-6 text-xs' : 'text-[11px]',
          status === 'sent' && 'bg-[var(--color-phase-autorite)] hover:bg-[var(--color-phase-autorite)]',
          status === 'bridge-down' && 'bg-[var(--color-pillar-education)] hover:bg-[var(--color-pillar-education)]',
          status === 'error' && 'bg-[var(--color-phase-conversion)] hover:bg-[var(--color-phase-conversion)]',
          status === 'idle' && 'bg-[var(--color-nmf-violet)] hover:bg-[var(--color-nmf-violet)]/90',
        )}
      >
        {sendButtonLabel()}
      </Button>
      <Button
        onClick={copyOnly}
        size={isHero ? 'lg' : 'default'}
        variant="outline"
        className={cn(
          'gap-2 rounded-xl font-medium uppercase tracking-[0.15em]',
          isHero ? 'h-12 px-4 text-xs' : 'h-9 px-3 text-[10px]'
        )}
        title="Copier le prompt seulement"
      >
        {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
        {isHero && (copied ? 'Copié' : 'Copier')}
      </Button>
    </div>
  );
}
