// Bouton "Exporter PNG" pour les carousels NMF.
// Inclure dans chaque carousel.html via :
//   <script src="../assets/export-png.js"></script>
// (chargement html2canvas via CDN au clic, zéro setup local)

(function() {
  const HTML2CANVAS_CDN = 'https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js';
  const SLIDE_W = 1080;
  const SLIDE_H = 1350;

  function injectButton() {
    const wrap = document.querySelector('.sc-wrap') || document.body;
    const bar = document.createElement('div');
    bar.style.cssText = 'display:flex;gap:12px;align-items:center;margin-top:16px;font-family:DM Sans,sans-serif;';
    bar.innerHTML = `
      <button id="nmf-export-btn" style="
        background:#7B4FE0;border:none;color:white;
        padding:11px 22px;border-radius:8px;cursor:pointer;
        font-size:13px;font-weight:500;letter-spacing:1px;
        text-transform:uppercase;font-family:inherit;
        transition:all .2s;">↓ Exporter PNG</button>
      <span id="nmf-export-status" style="
        font-size:12px;color:rgba(255,255,255,0.5);letter-spacing:1px;"></span>
    `;
    document.body.appendChild(bar);
    document.getElementById('nmf-export-btn').addEventListener('click', exportAll);
  }

  async function loadHtml2Canvas() {
    if (window.html2canvas) return;
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = HTML2CANVAS_CDN;
      s.onload = resolve;
      s.onerror = () => reject(new Error('Failed to load html2canvas'));
      document.head.appendChild(s);
    });
  }

  async function exportAll() {
    const btn = document.getElementById('nmf-export-btn');
    const status = document.getElementById('nmf-export-status');
    btn.disabled = true;
    btn.style.opacity = '0.5';
    status.textContent = 'Chargement html2canvas…';

    try {
      await loadHtml2Canvas();
    } catch (e) {
      status.textContent = 'Erreur : connexion CDN nécessaire';
      btn.disabled = false;
      btn.style.opacity = '1';
      return;
    }

    const slides = document.querySelectorAll('.slide');
    const inner = document.querySelector('.sc-inner');
    const wrap = document.querySelector('.sc-wrap');
    if (!slides.length || !inner) {
      status.textContent = 'Aucune slide trouvée';
      btn.disabled = false;
      btn.style.opacity = '1';
      return;
    }

    // Sauvegarder l'état initial
    const originalScale = inner.style.transform;
    const originalWrapW = wrap.style.width;
    const originalWrapH = wrap.style.height;

    // Désactiver le scaling le temps de l'export (rendre à 1:1)
    inner.style.transform = 'none';
    wrap.style.width = SLIDE_W + 'px';
    wrap.style.height = SLIDE_H + 'px';

    const initialOnIndex = Array.from(slides).findIndex(s => s.classList.contains('on'));
    const fileBase = (document.title || 'carousel-nmf')
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '');

    for (let i = 0; i < slides.length; i++) {
      status.textContent = `Export ${i + 1} / ${slides.length}…`;
      slides.forEach(s => s.classList.remove('on'));
      slides[i].classList.add('on');
      // laisser un tick au DOM
      await new Promise(r => setTimeout(r, 60));

      const canvas = await window.html2canvas(slides[i], {
        width: SLIDE_W,
        height: SLIDE_H,
        scale: 1,
        backgroundColor: null,
        useCORS: true,
        logging: false,
      });

      await new Promise(resolve => {
        canvas.toBlob(blob => {
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `${fileBase}-slide-${String(i + 1).padStart(2, '0')}.png`;
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
          resolve();
        }, 'image/png');
      });
    }

    // Restaurer l'état initial
    slides.forEach(s => s.classList.remove('on'));
    if (initialOnIndex >= 0) slides[initialOnIndex].classList.add('on');
    inner.style.transform = originalScale;
    wrap.style.width = originalWrapW;
    wrap.style.height = originalWrapH;

    status.textContent = `✓ ${slides.length} slides exportées`;
    btn.disabled = false;
    btn.style.opacity = '1';
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', injectButton);
  } else {
    injectButton();
  }
})();
