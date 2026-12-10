(() => {
  'use strict';
  const W = 1920, H = 1080;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tpl = document.getElementById('slides').content;
  const slides = [...tpl.children].filter(el => el.tagName === 'SECTION');
  const viewport = document.getElementById('viewport');
  const stage = document.getElementById('stage');
  const countEl = document.getElementById('count');
  const notesEl = document.getElementById('notes');
  let scale = 1, index = -1, step = 0, current = null;

  // ---------- scaling ----------
  function fit() {
    const vw = viewport.clientWidth, vh = viewport.clientHeight;
    scale = Math.min(vw / W, vh / H);
    stage.style.transform = `translate(${(vw - W * scale) / 2}px, ${(vh - H * scale) / 2}px) scale(${scale})`;
  }
  addEventListener('resize', fit);

  // ---------- fragments ----------
  function fragments(sec) {
    const list = [...sec.querySelectorAll('.fragment')];
    const groups = new Map();
    list.forEach((el, i) => {
      const k = el.hasAttribute('data-fragment-index') ? +el.dataset.fragmentIndex : 1000 + i;
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(el);
    });
    return [...groups.keys()].sort((a, b) => a - b).map(k => groups.get(k));
  }
  function applySteps(sec, n) {
    fragments(sec).forEach((g, i) => g.forEach(el => el.classList.toggle('visible', i < n)));
  }

  // ---------- transitions ----------
  const rect = el => {
    const r = el.getBoundingClientRect(), s = stage.getBoundingClientRect();
    return { x: (r.left - s.left) / scale, y: (r.top - s.top) / scale, w: r.width / scale, h: r.height / scale };
  };

  function magic(oldSec, newSec) {
    const anims = [];
    const olds = new Map([...oldSec.querySelectorAll('[data-magic]')].map(el => [el.dataset.magic, el]));
    const matched = new Set();
    newSec.querySelectorAll('[data-magic]').forEach(el => {
      const o = olds.get(el.dataset.magic);
      if (!o) return;
      const a = rect(o), b = rect(el);
      if (!b.w || !b.h) return;
      matched.add(el);
      const tf = `translate(${a.x - b.x}px, ${a.y - b.y}px) scale(${a.w / b.w}, ${a.h / b.h})`;
      anims.push(el.animate(
        [{ transformOrigin: '0 0', transform: tf }, { transformOrigin: '0 0', transform: 'none' }],
        { duration: 900, easing: 'cubic-bezier(.45,0,.2,1)' }));
    });
    // everything else on the new slide fades in
    [...newSec.children].forEach(el => {
      if (matched.has(el) || el.tagName === 'ASIDE') return;
      if ([...matched].some(m => el.contains(m))) return;
      anims.push(el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, delay: 150, easing: 'ease-out', fill: 'backwards' }));
    });
    oldSec.remove();
    return Promise.all(anims.map(a => a.finished.catch(() => {})));
  }

  function fade(oldSec, newSec) {
    const a = newSec.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, easing: 'ease-in-out' });
    return a.finished.catch(() => {}).then(() => oldSec.remove());
  }

  // ---------- navigation ----------
  function settle() {
    // finish a transition that is still running when the next click comes
    stage.querySelectorAll(':scope > section').forEach(s => { if (s !== current) s.remove(); });
    if (current && current.getAnimations) {
      current.getAnimations({ subtree: true }).forEach(a => { if (!(window.CSSAnimation && a instanceof CSSAnimation) && !(window.CSSTransition && a instanceof CSSTransition)) a.finish(); });
    }
  }

  function render(i, s, dir) {
    settle();
    const sec = slides[i].cloneNode(true);
    applySteps(sec, s);
    const old = current;
    stage.appendChild(sec);
    current = sec;
    const prevIndex = index;
    index = i; step = s;
    if (old && !reduce && sec.animate) {
      // A slide's data-transition says how it leaves; going back, the slide we land on decides.
      const from = dir > 0 ? slides[prevIndex] : slides[i];
      (from.dataset.transition === 'magic' ? magic : fade)(old, sec);
    } else if (old) { old.remove(); }
    update();
  }

  function update() {
    countEl.textContent = `${index + 1} / ${slides.length}`;
    const aside = slides[index].querySelector('aside');
    notesEl.innerHTML = '';
    const head = document.createElement('b');
    head.textContent = `NOTAS · DIAPOSITIVA ${index + 1}`;
    notesEl.append(head, document.createTextNode(aside ? aside.textContent.trim() : '—'));
    const h = `#${index + 1}`;
    if (location.hash !== h) history.replaceState(null, '', h);
    // warm the next slide's images
    const nxt = slides[index + 1];
    if (nxt) nxt.querySelectorAll('img').forEach(im => { const p = new Image(); p.src = im.getAttribute('src'); });
  }

  function next() {
    const groups = fragments(current);
    if (step < groups.length) {
      groups[step].forEach(el => el.classList.add('visible'));
      step++;
      return;
    }
    if (index < slides.length - 1) render(index + 1, 0, 1);
  }
  function prev() {
    if (step > 0) {
      step--;
      fragments(current)[step].forEach(el => el.classList.remove('visible'));
      return;
    }
    if (index > 0) render(index - 1, fragments(slides[index - 1]).length, -1);
  }
  function go(i) {
    i = Math.max(0, Math.min(slides.length - 1, i));
    if (i !== index) render(i, 0, i > index ? 1 : -1);
  }

  // ---------- input ----------
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(k)) { e.preventDefault(); next(); }
    else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(k)) { e.preventDefault(); prev(); }
    else if (k === 'Home') go(0);
    else if (k === 'End') go(slides.length - 1);
    else if (k === 'n' || k === 'N') toggleNotes();
    else if (k === 'f' || k === 'F') toggleFull();
    else if (k === '?' || k === 'h' || k === 'H') document.body.classList.toggle('help');
    else if (k === 'Escape') document.body.classList.remove('help');
  });

  let sx = 0, sy = 0, st = 0, moved = false;
  viewport.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; st = Date.now(); moved = false; });
  viewport.addEventListener('pointermove', e => { if (e.buttons && Math.abs(e.clientX - sx) > 12) moved = true; });
  viewport.addEventListener('pointerup', e => {
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { dx < 0 ? next() : prev(); return; }
    if (moved || Date.now() - st > 600) return;
    if (document.body.classList.contains('help')) { document.body.classList.remove('help'); return; }
    // the round ‹ › buttons on the city slides work too
    const btn = e.target.closest && e.target.closest('.navbtn');
    if (btn) { btn.textContent.trim() === '‹' ? prev() : next(); return; }
    e.clientX < innerWidth * 0.3 ? prev() : next();
  });

  // controls
  let uiTimer;
  function showUI() {
    document.body.classList.add('ui');
    clearTimeout(uiTimer);
    uiTimer = setTimeout(() => document.body.classList.remove('ui'), 2600);
  }
  addEventListener('mousemove', showUI);
  addEventListener('touchstart', e => { if (e.touches[0].clientY > innerHeight * 0.8) showUI(); }, { passive: true });
  const bar = document.getElementById('bar');
  bar.addEventListener('pointerup', e => e.stopPropagation());
  bar.addEventListener('pointerdown', e => e.stopPropagation());
  document.getElementById('b-prev').onclick = () => { prev(); showUI(); };
  document.getElementById('b-next').onclick = () => { next(); showUI(); };
  const bNotes = document.getElementById('b-notes');
  function toggleNotes() {
    const on = document.body.classList.toggle('notes');
    bNotes.setAttribute('aria-pressed', on);
  }
  bNotes.onclick = toggleNotes;
  notesEl.addEventListener('pointerdown', e => e.stopPropagation());
  notesEl.addEventListener('pointerup', e => e.stopPropagation());
  function toggleFull() {
    const d = document, el = d.documentElement;
    if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
    else (el.requestFullscreen || el.webkitRequestFullscreen || (() => {})).call(el);
  }
  const bFull = document.getElementById('b-full');
  if (!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen)) bFull.hidden = true;
  bFull.onclick = toggleFull;
  document.getElementById('b-help').onclick = () => document.body.classList.toggle('help');

  addEventListener('hashchange', () => { const n = parseInt(location.hash.slice(1), 10); if (n) go(n - 1); });

  // ---------- start ----------
  fit();
  let start = parseInt(location.hash.slice(1), 10) - 1;
  if (!(start >= 0)) start = 0;
  const begin = () => { render(Math.min(start, slides.length - 1), 0, 0); showUI(); };
  (document.fonts && document.fonts.ready ? Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]) : Promise.resolve()).then(begin);

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
})();
