#!/usr/bin/env node
// Bridge local entre le dashboard et Claude Code.
// - POST /send  : queue un prompt dans .claude/queue/next-prompt.md (depuis le dashboard)
// - POST /done  : Claude signale la fin de génération (depuis /next)
// - GET  /events: stream SSE de tous les événements (toast dashboard)
// - GET  /status: ping
// Émet aussi une toast Windows native pour les events done/error.

import { createServer } from 'node:http';
import { writeFileSync, appendFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';

const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = join(__dirname, '..');
const queueDir = join(projectRoot, '.claude', 'queue');
mkdirSync(queueDir, { recursive: true });

const PORT = 3738;
const ORIGIN = process.env.BRIDGE_ALLOW_ORIGIN || '*';

const QUEUE_FILE = join(queueDir, 'next-prompt.md');
const HISTORY_FILE = join(queueDir, 'history.log');

// ── Event bus ───────────────────────────────────────────────────────────────
const events = [];          // ring buffer, last 50
const clients = new Set();  // SSE responses

function pushEvent(evt) {
  const enriched = {
    id: randomUUID(),
    ts: new Date().toISOString(),
    ...evt,
  };
  events.push(enriched);
  if (events.length > 50) events.shift();

  const payload = `data: ${JSON.stringify(enriched)}\n\n`;
  for (const res of clients) {
    try { res.write(payload); } catch {}
  }

  // Toast Windows pour done/error uniquement (pas pour progress/queued, trop bruyant)
  if (enriched.type === 'done' || enriched.type === 'error') {
    spawnWindowsToast(enriched);
  }

  const tag = enriched.type === 'done' ? '✓ done'
            : enriched.type === 'error' ? '✗ error'
            : enriched.type === 'queued' ? '· queued'
            : enriched.type === 'progress' ? '⟳ progress'
            : enriched.type;
  console.log(`[${enriched.ts}] ${tag} — ${enriched.hook || enriched.file || enriched.message || ''}`);
}

function spawnWindowsToast(evt) {
  const title = evt.type === 'error' ? 'NMF Carousels — Erreur' : 'NMF Carousels';
  const body  = evt.type === 'error'
    ? (evt.message || 'Erreur de génération')
    : `Carousel généré : ${evt.hook || evt.file || ''}`;

  const esc = s => String(s ?? '').replace(/'/g, "''").replace(/[<>&"]/g, c => ({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c]));
  const script = `
$ErrorActionPreference = 'SilentlyContinue'
try {
  [Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime] | Out-Null
  [Windows.Data.Xml.Dom.XmlDocument, Windows.Data.Xml.Dom.XmlDocument, ContentType = WindowsRuntime] | Out-Null
  $xml = New-Object Windows.Data.Xml.Dom.XmlDocument
  $xml.LoadXml('<toast><visual><binding template="ToastGeneric"><text>${esc(title)}</text><text>${esc(body)}</text></binding></visual></toast>')
  $toast = [Windows.UI.Notifications.ToastNotification]::new($xml)
  [Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier('NMF.Carousels').Show($toast)
} catch { }
`;
  try {
    const ps = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-Command', script], {
      windowsHide: true,
      stdio: 'ignore',
      detached: true,
    });
    ps.unref();
    ps.on('error', () => {});
  } catch {}
}

// ── Helpers ─────────────────────────────────────────────────────────────────
async function readBody(req) {
  return new Promise((resolve, reject) => {
    let b = '';
    req.on('data', c => { b += c; });
    req.on('end', () => resolve(b));
    req.on('error', reject);
  });
}

function setCors(res) {
  res.setHeader('Access-Control-Allow-Origin', ORIGIN);
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

// ── Server ──────────────────────────────────────────────────────────────────
const server = createServer(async (req, res) => {
  setCors(res);

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.method === 'GET' && req.url === '/status') {
    res.setHeader('Content-Type', 'application/json');
    res.writeHead(200);
    res.end(JSON.stringify({ ok: true, queueFile: QUEUE_FILE, events: events.length, clients: clients.size }));
    return;
  }

  // SSE stream
  if (req.method === 'GET' && req.url === '/events') {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.writeHead(200);
    res.write('retry: 3000\n\n');

    // Replay buffered events (marqués replay=true côté client → pas de toast)
    for (const evt of events) {
      res.write(`data: ${JSON.stringify({ ...evt, replay: true })}\n\n`);
    }

    clients.add(res);

    const hb = setInterval(() => {
      try { res.write(': hb\n\n'); } catch {}
    }, 25000);

    const close = () => {
      clearInterval(hb);
      clients.delete(res);
    };
    req.on('close', close);
    req.on('error', close);
    return;
  }

  // Queue depuis le dashboard
  if (req.method === 'POST' && req.url === '/send') {
    try {
      const body = await readBody(req);
      const { prompt, postId, hook, format, style } = JSON.parse(body);
      if (!prompt || typeof prompt !== 'string') {
        res.writeHead(400);
        res.end(JSON.stringify({ ok: false, error: 'prompt manquant' }));
        return;
      }
      // Style accepté : 'editorial-clair' | 'editorial-sombre' | 'papier-marker'
      const validStyles = ['editorial-clair', 'editorial-sombre', 'papier-marker'];
      const safeStyle = validStyles.includes(style) ? style : 'editorial-clair';
      const ts = new Date().toISOString();
      const content =
        `---\n` +
        `received: ${ts}\n` +
        `postId: ${postId || 'unknown'}\n` +
        `hook: ${(hook || '').replace(/\n/g, ' ')}\n` +
        `format: ${format || ''}\n` +
        `style: ${safeStyle}\n` +
        `---\n\n${prompt}\n`;
      writeFileSync(QUEUE_FILE, content, 'utf8');
      try { appendFileSync(HISTORY_FILE, `[${ts}] queue #${postId || '?'} [${safeStyle}] ${hook || ''}\n`, 'utf8'); } catch {}

      pushEvent({ type: 'queued', postId, hook, format, style: safeStyle });

      res.setHeader('Content-Type', 'application/json');
      res.writeHead(200);
      res.end(JSON.stringify({ ok: true, file: 'next-prompt.md', postId }));
    } catch (err) {
      res.writeHead(500);
      res.end(JSON.stringify({ ok: false, error: String(err) }));
    }
    return;
  }

  // Upload d'image base64 → écrit dans public/uploads/<timestamp>-<name>.<ext>
  if (req.method === 'POST' && req.url === '/upload-image') {
    try {
      const body = await readBody(req);
      const { name, dataUrl } = JSON.parse(body);
      if (!dataUrl || typeof dataUrl !== 'string') {
        res.writeHead(400);
        res.end(JSON.stringify({ ok: false, error: 'dataUrl manquant' }));
        return;
      }
      const m = dataUrl.match(/^data:image\/(\w+);base64,(.+)$/);
      if (!m) {
        res.writeHead(400);
        res.end(JSON.stringify({ ok: false, error: 'dataUrl invalide' }));
        return;
      }
      const ext = m[1] === 'jpeg' ? 'jpg' : m[1].toLowerCase();
      const buf = Buffer.from(m[2], 'base64');
      if (buf.length > 8 * 1024 * 1024) {
        res.writeHead(400);
        res.end(JSON.stringify({ ok: false, error: 'image > 8 MB' }));
        return;
      }
      const safeName = String(name || 'image').replace(/[^a-z0-9.-]/gi, '_').slice(0, 40).replace(/\.[^.]+$/, '');
      const filename = `${Date.now()}-${safeName}.${ext}`;
      const uploadsDir = join(projectRoot, 'public', 'uploads');
      mkdirSync(uploadsDir, { recursive: true });
      writeFileSync(join(uploadsDir, filename), buf);
      const url = `/uploads/${filename}`;
      const ts = new Date().toISOString();
      try { appendFileSync(HISTORY_FILE, `[${ts}] upload ${url} (${buf.length} bytes)\n`, 'utf8'); } catch {}
      res.setHeader('Content-Type', 'application/json');
      res.writeHead(200);
      res.end(JSON.stringify({ ok: true, url, bytes: buf.length }));
    } catch (err) {
      res.writeHead(500);
      res.end(JSON.stringify({ ok: false, error: String(err) }));
    }
    return;
  }

  // Sauvegarde un carousel édité sur disque (depuis l'éditeur inline)
  if (req.method === 'POST' && req.url === '/save-carousel') {
    try {
      const body = await readBody(req);
      const { file, html } = JSON.parse(body);
      if (!file || typeof file !== 'string' || !file.startsWith('public/carousels/') || !file.endsWith('.html')) {
        res.writeHead(400);
        res.end(JSON.stringify({ ok: false, error: 'chemin invalide — doit être public/carousels/*.html' }));
        return;
      }
      if (!html || typeof html !== 'string') {
        res.writeHead(400);
        res.end(JSON.stringify({ ok: false, error: 'html manquant' }));
        return;
      }
      // Normalise (pas de chemin relatif fuyant)
      const safe = file.replace(/\\/g, '/').replace(/\.\.+/g, '');
      const fullPath = join(projectRoot, safe);
      if (!fullPath.startsWith(join(projectRoot, 'public', 'carousels'))) {
        res.writeHead(400);
        res.end(JSON.stringify({ ok: false, error: 'chemin hors public/carousels/' }));
        return;
      }
      writeFileSync(fullPath, html, 'utf8');
      const ts = new Date().toISOString();
      try { appendFileSync(HISTORY_FILE, `[${ts}] save ${safe} (${html.length} bytes)\n`, 'utf8'); } catch {}
      res.setHeader('Content-Type', 'application/json');
      res.writeHead(200);
      res.end(JSON.stringify({ ok: true, bytes: html.length }));
    } catch (err) {
      res.writeHead(500);
      res.end(JSON.stringify({ ok: false, error: String(err) }));
    }
    return;
  }

  // Brainstorm : queue un prompt qui demande à Claude 3-5 angles concrets
  if (req.method === 'POST' && req.url === '/brainstorm') {
    try {
      const body = await readBody(req);
      const { topic } = JSON.parse(body);
      if (!topic || typeof topic !== 'string') {
        res.writeHead(400);
        res.end(JSON.stringify({ ok: false, error: 'topic manquant' }));
        return;
      }
      const brainstormId = `bs-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const ts = new Date().toISOString();
      const cleanTopic = topic.replace(/\n/g, ' ').trim();
      const content =
        `---\n` +
        `received: ${ts}\n` +
        `kind: brainstorm\n` +
        `brainstormId: ${brainstormId}\n` +
        `topic: ${cleanTopic}\n` +
        `---\n\n` +
        `BRAINSTORM — Propose 3 à 5 angles concrets pour un carousel Instagram NMF sur le sujet :\n\n` +
        `> ${cleanTopic}\n\n` +
        `Pour chaque angle, fournis : un hook provocateur (max 60 chars), un angle éditorial court (2-3 phrases), un format (« Carousel 3 slides » ou « Carousel 4 slides »), un style (« clair » / « sombre » / « mix »), un pilier (« MANIFESTE » | « OFFRE » | « PREUVE » | « ÉDUCATION » | « COULISSES »), une phase (« LANCEMENT » | « AUTORITÉ » | « CONVERSION »), et un CTA final (15-25 mots).\n\n` +
        `Au lieu de générer un carousel, **POST** la liste sur http://localhost:3738/brainstorm-result avec ce body JSON :\n` +
        `\`\`\`json\n` +
        `{\n` +
        `  "brainstormId": "${brainstormId}",\n` +
        `  "topic": "${cleanTopic.replace(/"/g, '\\"')}",\n` +
        `  "angles": [\n` +
        `    { "hook": "...", "angle": "...", "format": "Carousel 4 slides", "style": "mix", "pillar": "MANIFESTE", "phase": "LANCEMENT", "cta": "..." }\n` +
        `  ]\n` +
        `}\n` +
        `\`\`\`\n\n` +
        `Puis vide la queue (\`# Aucun prompt en queue\`). **N'écris aucun fichier HTML pour un brainstorm.**\n`;
      writeFileSync(QUEUE_FILE, content, 'utf8');
      try { appendFileSync(HISTORY_FILE, `[${ts}] brainstorm ${brainstormId} ${cleanTopic.slice(0, 80)}\n`, 'utf8'); } catch {}

      pushEvent({ type: 'queued', kind: 'brainstorm', brainstormId, topic: cleanTopic });

      res.setHeader('Content-Type', 'application/json');
      res.writeHead(200);
      res.end(JSON.stringify({ ok: true, brainstormId }));
    } catch (err) {
      res.writeHead(500);
      res.end(JSON.stringify({ ok: false, error: String(err) }));
    }
    return;
  }

  // Réception du résultat brainstorm depuis Claude Code
  if (req.method === 'POST' && req.url === '/brainstorm-result') {
    try {
      const body = await readBody(req);
      const { brainstormId, topic, angles } = JSON.parse(body);
      if (!Array.isArray(angles) || angles.length === 0) {
        res.writeHead(400);
        res.end(JSON.stringify({ ok: false, error: 'angles manquant ou vide' }));
        return;
      }
      const ts = new Date().toISOString();
      try { appendFileSync(HISTORY_FILE, `[${ts}] brainstorm-result ${brainstormId || '?'} (${angles.length} angles)\n`, 'utf8'); } catch {}

      pushEvent({ type: 'brainstorm-result', brainstormId, topic, angles });

      res.setHeader('Content-Type', 'application/json');
      res.writeHead(200);
      res.end(JSON.stringify({ ok: true }));
    } catch (err) {
      res.writeHead(500);
      res.end(JSON.stringify({ ok: false, error: String(err) }));
    }
    return;
  }

  // Claude signale la progression (progress / done / error)
  if (req.method === 'POST' && req.url === '/done') {
    try {
      const body = await readBody(req);
      const { postId, hook, file, status, message } = JSON.parse(body);
      const type = ['progress', 'done', 'error'].includes(status) ? status : 'done';
      const ts = new Date().toISOString();
      try { appendFileSync(HISTORY_FILE, `[${ts}] ${type} #${postId || '?'} ${file || ''} ${message || ''}\n`, 'utf8'); } catch {}

      pushEvent({ type, postId, hook, file, message });

      res.setHeader('Content-Type', 'application/json');
      res.writeHead(200);
      res.end(JSON.stringify({ ok: true }));
    } catch (err) {
      res.writeHead(500);
      res.end(JSON.stringify({ ok: false, error: String(err) }));
    }
    return;
  }

  res.writeHead(404);
  res.end(JSON.stringify({ ok: false, error: 'route inconnue' }));
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`▲ Claude bridge — http://localhost:${PORT}`);
  console.log(`  → Queue   : ${QUEUE_FILE}`);
  console.log(`  → SSE     : GET  /events`);
  console.log(`  → Done    : POST /done  { postId, hook, file, status?, message? }`);
  console.log(`  → Brain   : POST /brainstorm { topic } / POST /brainstorm-result { brainstormId, topic, angles }`);
  console.log(`  → Save    : POST /save-carousel { file: "public/carousels/...", html }`);
  console.log(`  → Dans Claude Code, tape /next pour exécuter le prompt en queue.`);
});
