// Export PNG des slides — html-to-image (SVG foreignObject)
// Le rendu se fait via le navigateur natif → supporte background-clip:text,
// oklch, color-mix, filters, transforms, et tout ce que le CSS moderne sait afficher.
// Bouton local + API window.__nmfExport pour pilotage depuis le dashboard.
//
// Qualité : supersampling configurable (pixelRatio 1 / 2 / 3).
// Défaut = 2 → rend à 2160×2700, Instagram downscale vers 1080×1350 = ultra net.

(function() {
  const LIB_CDN = 'https://cdn.jsdelivr.net/npm/html-to-image@1.11.13/dist/html-to-image.js';
  const SLIDE_W = 1080;
  const SLIDE_H = 1350;
  const QUALITY_KEY = 'nmf:export-quality';
  const QUALITY_DEFAULT = 2;

  function getQuality() {
    const stored = parseInt(localStorage.getItem(QUALITY_KEY) || '', 10);
    if ([1, 2, 3].includes(stored)) return stored;
    return QUALITY_DEFAULT;
  }
  function setQuality(q) {
    const v = [1, 2, 3].includes(+q) ? +q : QUALITY_DEFAULT;
    localStorage.setItem(QUALITY_KEY, String(v));
    const sel = document.getElementById('nmf-export-quality');
    if (sel) sel.value = String(v);
    return v;
  }

  function injectButton() {
    const bar = document.createElement('div');
    bar.style.cssText = 'display:flex;gap:12px;align-items:center;margin-top:16px;font-family:DM Sans,sans-serif;flex-wrap:wrap;';
    bar.innerHTML = `
      <button id="nmf-export-btn" style="
        background:#7B4FE0;border:none;color:white;
        padding:11px 22px;border-radius:8px;cursor:pointer;
        font-size:13px;font-weight:500;letter-spacing:1px;
        text-transform:uppercase;font-family:inherit;
        transition:all .2s;">↓ Exporter PNG</button>
      <label style="display:inline-flex;align-items:center;gap:6px;font-size:11px;color:rgba(255,255,255,0.55);letter-spacing:1px;text-transform:uppercase;">
        Qualité
        <select id="nmf-export-quality" style="
          background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.18);
          color:rgba(255,255,255,0.85);padding:6px 8px;border-radius:5px;
          font-size:11px;font-family:inherit;cursor:pointer;letter-spacing:0.5px;">
          <option value="1">1× — 1080×1350</option>
          <option value="2">2× — 2160×2700</option>
          <option value="3">3× — 3240×4050 (HD)</option>
        </select>
      </label>
      <span id="nmf-export-status" style="
        font-size:12px;color:rgba(255,255,255,0.5);letter-spacing:1px;"></span>
    `;
    document.body.appendChild(bar);
    const sel = document.getElementById('nmf-export-quality');
    sel.value = String(getQuality());
    sel.addEventListener('change', e => setQuality(e.target.value));
    document.getElementById('nmf-export-btn').addEventListener('click', () => exportSlides(null));
  }

  async function loadLib() {
    if (window.htmlToImage) return;
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = LIB_CDN;
      s.onload = resolve;
      s.onerror = () => reject(new Error('Failed to load html-to-image'));
      document.head.appendChild(s);
    });
  }

  // Attend que toutes les polices web ET les images du slide soient prêtes.
  async function waitForAssets(slide) {
    // Polices : Cormorant Garamond + DM Sans doivent être chargées sinon le rendu fallback Times/Arial.
    try {
      if (document.fonts && document.fonts.ready) await document.fonts.ready;
    } catch {}
    // Images : on attend que chaque <img> soit complètement décodée.
    const imgs = Array.from(slide.querySelectorAll('img'));
    await Promise.all(imgs.map(img => {
      if (img.complete && img.naturalWidth > 0) {
        return img.decode ? img.decode().catch(() => null) : Promise.resolve();
      }
      return new Promise(resolve => {
        img.addEventListener('load', () => resolve(), { once: true });
        img.addEventListener('error', () => resolve(), { once: true });
      });
    }));
  }

  async function capture(slide) {
    const pixelRatio = getQuality();
    await waitForAssets(slide);
    return await window.htmlToImage.toPng(slide, {
      width: SLIDE_W,
      height: SLIDE_H,
      pixelRatio,
      cacheBust: true,
      skipFonts: false,
      style: {
        width: SLIDE_W + 'px',
        height: SLIDE_H + 'px',
      },
    });
  }

  function downloadDataUrl(dataUrl, filename) {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  // indices: array d'indices à exporter, null = tout
  async function exportSlides(indices) {
    const btn = document.getElementById('nmf-export-btn');
    const status = document.getElementById('nmf-export-status');
    if (btn) { btn.disabled = true; btn.style.opacity = '0.5'; }
    if (status) status.textContent = 'Chargement…';

    try {
      await loadLib();
    } catch (e) {
      if (status) status.textContent = 'Erreur : connexion CDN nécessaire';
      if (btn) { btn.disabled = false; btn.style.opacity = '1'; }
      return;
    }

    const slides = document.querySelectorAll('.slide');
    const inner = document.querySelector('.sc-inner');
    const wrap = document.querySelector('.sc-wrap');
    if (!slides.length || !inner) {
      if (status) status.textContent = 'Aucune slide trouvée';
      if (btn) { btn.disabled = false; btn.style.opacity = '1'; }
      return;
    }

    const targetIdx = indices && indices.length
      ? indices.filter(i => i >= 0 && i < slides.length)
      : Array.from({ length: slides.length }, (_, i) => i);
    if (!targetIdx.length) {
      if (status) status.textContent = 'Rien à exporter';
      if (btn) { btn.disabled = false; btn.style.opacity = '1'; }
      return;
    }

    // Sauvegarder l'état initial
    const originalScale = inner.style.transform;
    const originalWrapW = wrap.style.width;
    const originalWrapH = wrap.style.height;
    inner.style.transform = 'none';
    wrap.style.width = SLIDE_W + 'px';
    wrap.style.height = SLIDE_H + 'px';

    const initialOnIndex = Array.from(slides).findIndex(s => s.classList.contains('on'));
    const fileBase = (document.title || 'carousel-nmf')
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '');

    for (let n = 0; n < targetIdx.length; n++) {
      const i = targetIdx[n];
      if (status) status.textContent = `Export ${n + 1}/${targetIdx.length} (slide ${i + 1})…`;
      slides.forEach(s => s.classList.remove('on'));
      slides[i].classList.add('on');
      // Settle time : on laisse au layout, fonts et textures le temps de se stabiliser
      // avant la capture (essentiel quand pixelRatio > 1 sinon artefacts de rendu)
      await new Promise(r => setTimeout(r, 220));

      try {
        const dataUrl = await capture(slides[i]);
        downloadDataUrl(dataUrl, `${fileBase}-slide-${String(i + 1).padStart(2, '0')}.png`);
      } catch (err) {
        console.error('[NMF Export] capture error:', err);
        if (status) status.textContent = `✗ erreur slide ${i + 1}`;
      }
    }

    // Restaurer l'état
    slides.forEach(s => s.classList.remove('on'));
    if (initialOnIndex >= 0) slides[initialOnIndex].classList.add('on');
    inner.style.transform = originalScale;
    wrap.style.width = originalWrapW;
    wrap.style.height = originalWrapH;

    if (status) status.textContent = `✓ ${targetIdx.length} slide${targetIdx.length > 1 ? 's' : ''} exportée${targetIdx.length > 1 ? 's' : ''}`;
    if (btn) { btn.disabled = false; btn.style.opacity = '1'; }
  }

  function exportAll() { return exportSlides(null); }
  function exportCurrent() {
    const slides = document.querySelectorAll('.slide');
    const idx = Array.from(slides).findIndex(s => s.classList.contains('on'));
    return exportSlides(idx >= 0 ? [idx] : null);
  }

  // API publique pour carousel-editor.js / dashboard
  window.__nmfExport = { exportAll, exportCurrent, exportSlides, getQuality, setQuality };

  // Skip en mode preview (galerie) — pas de bouton d'export sur les thumbnails
  const PREVIEW_MODE = new URLSearchParams(location.search).get('preview') === '1';
  if (PREVIEW_MODE) return;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', injectButton);
  } else {
    injectButton();
  }
})();
