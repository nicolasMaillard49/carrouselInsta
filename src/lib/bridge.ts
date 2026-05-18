import type { Post } from './types';
import { buildClaudePrompt } from './calendrier';
import { STYLE_LABELS, type CarouselStyle } from './idea-bridge';

const BRIDGE_URL = process.env.NEXT_PUBLIC_BRIDGE_URL || 'http://localhost:3738';

export type SendResult =
  | { kind: 'sent'; postId: string }
  | { kind: 'bridge-down' }
  | { kind: 'error'; message: string };

export async function sendToClaudeCode(post: Post, style: CarouselStyle = 'editorial-clair'): Promise<SendResult> {
  const basePrompt = buildClaudePrompt(post);
  // On injecte la consigne de style en tête du prompt pour que Claude la voie en premier
  const prompt = `⚠️ STYLE IMPOSÉ : ${STYLE_LABELS[style]} (clé : \`${style}\`). Respecte intégralement la DA documentée dans le skill carousel-insta pour ce style — ne demande pas de confirmation, génère directement.\n\n${basePrompt}`;

  // Backup presse-papier (utile si le bridge est down)
  try { await navigator.clipboard.writeText(prompt); } catch {}

  try {
    const res = await fetch(`${BRIDGE_URL}/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt,
        postId: post.id,
        hook: post.hook,
        format: post.format,
        style,
      }),
    });
    if (!res.ok) {
      return { kind: 'error', message: `HTTP ${res.status}` };
    }
    return { kind: 'sent', postId: post.id };
  } catch {
    return { kind: 'bridge-down' };
  }
}
