const BRIDGE_URL = process.env.NEXT_PUBLIC_BRIDGE_URL || 'http://localhost:3738';

export type IdeaAngle = {
  hook: string;
  angle: string;
  format: string;            // ex. "Carousel 4 slides"
  style: 'clair' | 'sombre' | 'mix' | string;
  pillar?: string;           // MANIFESTE / OFFRE / PREUVE / ÉDUCATION / COULISSES
  phase?: string;            // LANCEMENT / AUTORITÉ / CONVERSION
  cta: string;
};

export type BrainstormResult = {
  brainstormId: string;
  topic: string;
  angles: IdeaAngle[];
};

export type BrainstormStart =
  | { kind: 'ok'; brainstormId: string }
  | { kind: 'bridge-down' }
  | { kind: 'error'; message: string };

export async function startBrainstorm(topic: string): Promise<BrainstormStart> {
  try {
    const res = await fetch(`${BRIDGE_URL}/brainstorm`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic }),
    });
    if (!res.ok) return { kind: 'error', message: `HTTP ${res.status}` };
    const json = await res.json();
    if (!json.ok || !json.brainstormId) return { kind: 'error', message: json.error || 'pas de brainstormId' };
    return { kind: 'ok', brainstormId: json.brainstormId };
  } catch {
    return { kind: 'bridge-down' };
  }
}

const todayIso = () => new Date().toISOString().slice(0, 10);

export type CarouselStyle = 'editorial-clair' | 'editorial-sombre' | 'papier-marker';

export const STYLE_LABELS: Record<CarouselStyle, string> = {
  'editorial-clair':   'Style 1A — Éditorial NMF (clair)',
  'editorial-sombre':  'Style 1B — Éditorial NMF (sombre)',
  'papier-marker':     'Style 2 — Papier-Marker (cahier d\'écolier)',
};

export function buildAnglePrompt(topic: string, angle: IdeaAngle, style: CarouselStyle = 'editorial-clair'): string {
  const phase = angle.phase || 'LANCEMENT';
  const pillar = angle.pillar || 'MANIFESTE';
  return `Crée un carousel Instagram NMF sur "${angle.hook}" — ${angle.format}, phase ${phase}, pilier ${pillar}.

Sujet d'origine : ${topic}

Angle : ${angle.angle}

CTA final : ${angle.cta}

⚠️ STYLE IMPOSÉ : ${STYLE_LABELS[style]} (clé : \`${style}\`). Respecte intégralement la DA documentée dans le skill carousel-insta pour ce style — ne demande pas de confirmation, génère directement.

Inclus le script d'export PNG via <script src="/assets/export-png.js"></script>.

Sauvegarde-le dans public/carousels/${todayIso()}-<slug>.html (slug à partir du hook).`;
}

export type SendAngleResult =
  | { kind: 'sent'; postId: string }
  | { kind: 'bridge-down' }
  | { kind: 'error'; message: string };

export async function sendAngle(topic: string, angle: IdeaAngle, style: CarouselStyle = 'editorial-clair'): Promise<SendAngleResult> {
  const prompt = buildAnglePrompt(topic, angle, style);
  const postId = `idea-${Date.now().toString(36)}`;
  try {
    const res = await fetch(`${BRIDGE_URL}/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt,
        postId,
        hook: angle.hook,
        format: angle.format,
        style,
      }),
    });
    if (!res.ok) return { kind: 'error', message: `HTTP ${res.status}` };
    return { kind: 'sent', postId };
  } catch {
    return { kind: 'bridge-down' };
  }
}
