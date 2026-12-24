(function () {
  'use strict';
  const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s);
  const nav = $('#nav'), burger = $('.burger'), dialog = $('#signin');
  const onScroll = () => nav.classList.toggle('scrolled', scrollY > 30);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  const menu = open => { nav.classList.toggle('open', open); burger.setAttribute('aria-expanded', open); };
  burger.addEventListener('click', () => menu(!nav.classList.contains('open')));
  $$('#menu a, .signin').forEach(a => a.addEventListener('click', () => menu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape') menu(false); });
  $('.signin').addEventListener('click', () => dialog.showModal());
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  $('[data-year]').textContent = new Date().getFullYear();

  // a photo that fails to load leaves the styled background instead of a broken icon
  $$('img').forEach(i => {
    const hide = () => { i.style.visibility = 'hidden'; };
    if (i.complete && !i.naturalWidth && i.loading !== 'lazy') hide(); else i.addEventListener('error', hide);
  });

  if ('IntersectionObserver' in window) {
    document.documentElement.classList.add('js');
    const seen = new IntersectionObserver(list => list.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }), { threshold: .12 });
    $$('.reveal').forEach(el => seen.observe(el));
  }

  // live 3D bedroom preview
  const canvas = $('#preview');
  try {
    const room = new DreamRoom.Room(canvas);
    room.cam.dist = 8.6;
    let visible = false, dragging = null, touched = false, last = 0;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const spin = t => {
      if (!visible) return;
      if (!touched && !still) { room.cam.yaw = .55 * Math.sin(t / 5000); room.render(); }
      last = requestAnimationFrame(spin);
    };
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; cancelAnimationFrame(last); if (visible) { room.render(); last = requestAnimationFrame(spin); } }).observe(canvas);
    canvas.addEventListener('pointerdown', e => { dragging = e.clientX; touched = true; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', e => { if (dragging === null) return; room.cam.yaw -= (e.clientX - dragging) * .008; dragging = e.clientX; room.render(); });
    ['pointerup', 'pointercancel'].forEach(n => canvas.addEventListener(n, () => { dragging = null; }));
    $$('[data-wall]').forEach(b => b.addEventListener('click', () => {
      room.state.wall = b.dataset.wall;
      $$('[data-wall]').forEach(o => o.setAttribute('aria-pressed', o === b));
      room.render();
    }));
  } catch (err) {
    canvas.replaceWith(Object.assign(document.createElement('p'), { textContent: '3D preview needs a browser with WebGL.', className: 'lede' }));
  }
})();
