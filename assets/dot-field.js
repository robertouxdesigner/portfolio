/* Dot field: grid of squares that react to the pointer (push + grow + turn into diamonds,
   the dot nearest the cursor becomes an accent diamond). Canvas 2D, only runs while the
   pointer is near/moving or energy is decaying. Reverse-engineered from the punkmetrics.com
   hero effect and ported to vanilla JS. Colors/size via CSS vars on the host:
   --dots-color, --dots-accent, --dots-size. */
(function () {
  var host = document.querySelector('.hero-mono');
  if (!host) return;
  var C = { gap: 32, radius: 170, push: 10, size: 2, grow: 6, restAlpha: .16, litAlpha: .74,
            turnFrom: .35, turnTo: .65, decay: .9, accentSize: 10, feather: 88 };
  var QUARTER = Math.PI / 4;
  var smooth = function (v) { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); };

  var canvas = document.createElement('canvas');
  canvas.className = 'dot-field__canvas';
  canvas.setAttribute('aria-hidden', 'true');
  host.insertBefore(canvas, host.firstChild);
  var ctx = canvas.getContext('2d');
  if (!ctx) return;

  var reduced = matchMedia('(prefers-reduced-motion: reduce)');
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var dots = [], pointer = null, running = false, last = 0, W = 0, H = 0, frameId = 0;
  var color = '#1d1d1f', accent = '#a99cf0', size = C.size;

  function layout() {
    var r = canvas.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return;
    var d = Math.min(2, devicePixelRatio || 1);
    W = r.width; H = r.height;
    canvas.width = Math.round(W * d); canvas.height = Math.round(H * d);
    ctx.setTransform(d, 0, 0, d, 0, 0);
    var cs = getComputedStyle(host);
    color = cs.getPropertyValue('--dots-color').trim() || color;
    accent = cs.getPropertyValue('--dots-accent').trim() || accent;
    size = parseFloat(cs.getPropertyValue('--dots-size')) || C.size;

    /* Areas the dots should fade away from (text/buttons): any [data-dots-avoid] element */
    var avoid = [];
    host.querySelectorAll('[data-dots-avoid]').forEach(function (el) {
      var soft = parseFloat(el.dataset.dotsAvoid) || C.feather, b = el.getBoundingClientRect();
      if (b.width > 1) avoid.push({ l: b.left - r.left, r: b.right - r.left, t: b.top - r.top, b: b.bottom - r.top, s: soft });
    });
    function show(x, y) {
      var v = 1;
      for (var i = 0; i < avoid.length; i++) {
        var a = avoid[i];
        v = Math.min(v, Math.hypot(Math.max(a.l - x, 0, x - a.r), Math.max(a.t - y, 0, y - a.b)) / a.s);
      }
      return smooth(v);
    }
    var old = {}; dots.forEach(function (o) { old[o.x + ':' + o.y] = o.energy; });
    dots = [];
    var g = C.gap, x0 = g / 2 + (W % g) / 2, y0 = g / 2 + (H % g) / 2;
    for (var y = y0; y < H; y += g)
      for (var x = x0; x < W; x += g) {
        var s = show(x, y);
        if (s > .02) dots.push({ x: x, y: y, show: s, energy: old[x + ':' + y] || 0 });
      }
    if (draw(performance.now())) wake();
  }

  function track(x, y) {
    var r = canvas.getBoundingClientRect();
    var inside = y > r.top && y < r.bottom && x > r.left && x < r.right;
    if (inside || pointer) { pointer = inside ? { x: x - r.left, y: y - r.top } : null; wake(); }
  }
  function release() { if (pointer || running) { pointer = null; wake(); } }
  function wake() { if (!running) { running = true; frameId = requestAnimationFrame(frame); } }
  function frame() { running = draw(performance.now()); if (running) frameId = requestAnimationFrame(frame); }

  function nearest() {
    if (!pointer) return null;
    var best = null, min = C.gap;
    for (var i = 0; i < dots.length; i++) {
      var o = dots[i]; if (o.show <= .6) continue;
      var d = Math.hypot(o.x - pointer.x, o.y - pointer.y);
      if (d < min) { min = d; best = o; }
    }
    return best;
  }

  function square(x, y, s, rot) {
    var h = s / 2;
    if (!rot) { ctx.fillRect(x - h, y - h, s, s); return; }
    var c = Math.cos(rot) * h, n = Math.sin(rot) * h;
    ctx.beginPath();
    ctx.moveTo(x - c + n, y - n - c); ctx.lineTo(x + c + n, y + n - c);
    ctx.lineTo(x + c - n, y + n + c); ctx.lineTo(x - c - n, y - n + c);
    ctx.fill();
  }

  function draw(now) {
    var rm = reduced.matches;
    var k = Math.pow(C.decay, Math.min(4, (now - last) / 16.7)); last = now;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = color;
    var hot = nearest(), active = false;
    for (var i = 0; i < dots.length; i++) {
      var o = dots[i], near = 0, ux = 0, uy = 0;
      if (pointer) {
        var dx = o.x - pointer.x, dy = o.y - pointer.y, d = Math.hypot(dx, dy);
        near = Math.max(0, 1 - d / C.radius);
        if (d > .001) { ux = dx / d; uy = dy / d; }
      }
      o.energy = Math.max(o.energy * k, near * near);
      if (o.energy < .004) o.energy = 0; else active = true;
      if (o === hot) continue;
      var turn = rm ? 0 : smooth((o.energy - C.turnFrom) / (C.turnTo - C.turnFrom)) * o.show;
      var push = rm ? 0 : smooth(near) * o.show * C.push;
      var s = size + C.grow * o.energy * o.show * (1 - .3 * turn);
      ctx.globalAlpha = (C.restAlpha + C.litAlpha * o.energy) * o.show;
      square(o.x + ux * push, o.y + uy * push, s, turn * QUARTER);
    }
    if (hot) { ctx.globalAlpha = 1; ctx.fillStyle = accent; square(hot.x, hot.y, C.accentSize, QUARTER); }
    ctx.globalAlpha = 1;
    return active;
  }

  new ResizeObserver(layout).observe(host);
  addEventListener('resize', layout);
  if (document.fonts && document.fonts.status === 'loading') document.fonts.ready.then(layout);
  new IntersectionObserver(function (e) { if (!e[0].isIntersecting) release(); }).observe(host);
  reduced.addEventListener('change', function () { pointer = null; layout(); });
  if (fine) {
    addEventListener('pointermove', function (e) { track(e.clientX, e.clientY); }, { passive: true });
    document.documentElement.addEventListener('pointerleave', release);
  }
  layout();
  canvas.dataset.ready = '';
})();
