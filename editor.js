(function () {
  'use strict';
  const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s);
  const { Room, CATALOG, ROOMS, STYLES, item } = DreamRoom;
  const canvas = $('#scene'), KEY = 'dream-room-v1';
  let room;
  try { room = new Room(canvas); }
  catch (e) { $('.stage').textContent = 'The 3D editor needs a browser with WebGL enabled.'; return; }

  const toast = text => { const t = $('#toast'); t.textContent = text; t.classList.add('on'); clearTimeout(t.timer); t.timer = setTimeout(() => t.classList.remove('on'), 2200); };
  const read = () => {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      return s && ROOMS[s.room] && Array.isArray(s.items) && s.items.every(i => CATALOG[i.type]) ? s : null;
    } catch (e) { return null; }
  };
  const current = () => room.state.items[room.selected];

  // address parameters (?room=&style=) win over the saved design
  const q = new URLSearchParams(location.search), saved = read();
  const wanted = Object.hasOwn(ROOMS, q.get('room')) ? q.get('room') : null;
  const style = Object.hasOwn(STYLES, q.get('style')) ? q.get('style') : null;
  if (saved && !wanted && !style) Object.assign(room.state, saved);
  else { room.state.room = wanted || 'living'; room.state.items = ROOMS[room.state.room](); if (style) room.applyStyle(style); }

  function sync() {
    const s = room.state, i = current();
    $('#selection').hidden = !i;
    if (i) { $('#selname').textContent = CATALOG[i.type].name; $('#tint').value = i.colour; }
    $$('[data-room]').forEach(b => b.setAttribute('aria-pressed', b.dataset.room === s.room));
    $$('[data-floor]').forEach(b => b.setAttribute('aria-pressed', b.dataset.floor === s.floor));
    $$('[data-wall]').forEach(b => b.setAttribute('aria-pressed', b.dataset.wall === s.wall));
    $$('[data-view]').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === room.cam.mode));
    $('#wallpick').value = s.wall; $('#bright').value = s.bright; $('#warmth').value = s.warmth; $('#lamps').checked = s.lamps;
    const list = $('#pieces');
    list.replaceChildren(new Option('Select a piece in the room', -1), ...s.items.map((p, n) => new Option(CATALOG[p.type].name, n)));
    list.value = room.selected;
    room.render();
  }
  const select = n => { room.selected = n; sync(); };

  Object.entries(CATALOG).forEach(([type, d]) => {
    const b = Object.assign(document.createElement('button'), { textContent: '+ ' + d.name });
    b.addEventListener('click', () => {
      const i = item(type, 0, 0);
      room.state.items.push(i); room.move(i, 0, d.wall ? -room.D : .4);
      select(room.state.items.length - 1);
    });
    $('#catalog').append(b);
  });
  const on = (sel, fn, ev = 'click') => $$(sel).forEach(el => el.addEventListener(ev, () => fn(el)));
  on('[data-room]', b => { room.state.room = b.dataset.room; room.state.items = ROOMS[b.dataset.room](); select(-1); });
  on('#style', el => { room.applyStyle(el.value); sync(); }, 'change');
  on('#pieces', el => select(+el.value), 'change');
  on('[data-wall]', b => { room.state.wall = b.dataset.wall; sync(); });
  on('#wallpick', el => { room.state.wall = el.value; sync(); }, 'input');
  on('[data-floor]', b => { room.state.floor = b.dataset.floor; room.state.floorColor = b.dataset.tone; sync(); });
  on('#bright', el => { room.state.bright = +el.value; room.render(); }, 'input');
  on('#warmth', el => { room.state.warmth = +el.value; room.render(); }, 'input');
  on('#lamps', el => { room.state.lamps = el.checked; room.render(); }, 'change');
  on('[data-view]', b => { room.cam.mode = b.dataset.view; room.cam.yaw = b.dataset.view === 'walk' ? 0 : .55; room.cam.pitch = .55; sync(); });
  on('#tint', el => { if (current()) { current().colour = el.value; room.render(); } }, 'input');

  const rotate = () => { const i = current(); if (!i || CATALOG[i.type].wall) return; i.r = (i.r + Math.PI/4) % (Math.PI*2); room.move(i, i.x, i.z); room.render(); };
  const remove = () => { if (!current()) return; room.state.items.splice(room.selected, 1); select(-1); };
  on('#rotate', rotate); on('#remove', remove);
  on('#copy', () => {
    const i = current(); if (!i) return;
    const c = { ...i }; room.state.items.push(c); room.move(c, i.x + .45, i.z + .45); select(room.state.items.length - 1);
  });
  on('#save', () => { try { localStorage.setItem(KEY, JSON.stringify(room.state)); toast('Saved in this browser'); } catch (e) { toast('This browser blocked saving'); } });
  on('#reset', () => { room.state.items = ROOMS[room.state.room](); room.cam = { yaw: .55, pitch: .55, dist: 9, mode: 'orbit' }; select(-1); });
  on('#shot', () => {
    const n = room.selected; room.selected = -1; room.render();
    canvas.toBlob(blob => {
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'my-dream-room.png' });
      a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      room.selected = n; room.render();
    });
  });

  const pointers = new Map();
  let drag = null, pinch = 0;
  const zoom = f => { room.cam.dist = Math.max(4.5, Math.min(16, room.cam.dist * f)); room.render(); };
  canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture(e.pointerId); canvas.focus({ preventScroll: true });
    pointers.set(e.pointerId, e);
    if (pointers.size > 1) { drag = null; pinch = 0; return; }
    const n = room.pick(e.clientX, e.clientY);
    select(n);
    const i = current(), p = i && room.floorPoint(e.clientX, e.clientY);
    drag = { x: e.clientX, y: e.clientY, i, dx: p ? i.x - p[0] : 0, dz: p ? i.z - p[1] : 0 };
  });
  canvas.addEventListener('pointermove', e => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, e);
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      if (pinch) zoom(pinch / d);
      pinch = d; return;
    }
    if (!drag) return;
    if (drag.i) {
      const p = room.floorPoint(e.clientX, e.clientY);
      if (p) room.move(drag.i, p[0] + drag.dx, p[1] + drag.dz);
    } else {
      room.cam.yaw -= (e.clientX - drag.x) * .008;
      room.cam.pitch = Math.max(.12, Math.min(1.35, room.cam.pitch + (e.clientY - drag.y) * .006));
      drag.x = e.clientX; drag.y = e.clientY;
    }
    room.render();
  });
  ['pointerup', 'pointercancel'].forEach(n => canvas.addEventListener(n, e => { pointers.delete(e.pointerId); drag = null; pinch = 0; }));
  canvas.addEventListener('wheel', e => { e.preventDefault(); zoom(e.deltaY > 0 ? 1.08 : .92); }, { passive: false });
  canvas.addEventListener('keydown', e => {
    const i = current(), step = { ArrowLeft: [-.1, 0], ArrowRight: [.1, 0], ArrowUp: [0, -.1], ArrowDown: [0, .1] }[e.key];
    if (i && step) { e.preventDefault(); room.move(i, i.x + step[0], i.z + step[1]); room.render(); }
    else if (e.key === 'r') rotate();
    else if (e.key === 'Delete' || e.key === 'Backspace') remove();
  });
  sync();
})();
