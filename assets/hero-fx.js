/* Hero parallax + custom arrow cursor.
   Options via window.HeroFX.config; toggles via HeroFX.set({parallax:false, cursor:false}). */
(function () {
  var fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  var reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
  var cfg = { parallax: !reduce, cursor: fine && !reduce, mouseAmt: 1, scrollAmt: 1 };
  var hero = document.querySelector('.hero-mono');
  var wm = document.querySelector('.hero-wordmark');
  var person = document.querySelector('.hero-person');

  /* ---------- Parallax ---------- */
  var mx = 0, my = 0, tx = 0, ty = 0, sy = 0, tsy = 0;
  addEventListener('pointermove', function (e) {
    tx = (e.clientX / innerWidth - 0.5) * 2;
    ty = (e.clientY / innerHeight - 0.5) * 2;
  }, { passive: true });
  function readScroll() {
    if (!hero) return;
    var r = hero.getBoundingClientRect();
    tsy = Math.max(-1, Math.min(1, -r.top / Math.max(r.height, 1)));
  }
  addEventListener('scroll', readScroll, { passive: true });
  readScroll();
  function tr(el, x, y) { if (el) el.style.transform = 'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,0)'; }
  function parallax() {
    mx += (tx - mx) * 0.07; my += (ty - my) * 0.07; sy += (tsy - sy) * 0.12;
    if (cfg.parallax) {
      var m = cfg.mouseAmt, s = cfg.scrollAmt;
      tr(wm, -mx * 14 * m, -my * 10 * m + sy * 90 * s);      /* back layer: drifts slower on scroll */
      if (person) person.style.translate = (mx * 10 * m).toFixed(2) + 'px 0'; /* x only: stays glued to the bottom */
    } else { tr(wm, 0, 0); if (person) person.style.translate = 'none'; }
  }


  /* ---------- 24-column guide lines: from the very top of the page down to the marquee band ---------- */
  var band = document.querySelector('.marquee-band');
  if (band) {
    var gl = document.createElement('div');
    gl.className = 'grid-lines'; gl.setAttribute('aria-hidden', 'true');
    document.body.appendChild(gl);
    var fit = function () { gl.style.height = (band.getBoundingClientRect().top + scrollY) + 'px'; };
    fit(); addEventListener('resize', fit); addEventListener('load', fit);
    if (window.ResizeObserver) new ResizeObserver(fit).observe(document.body);
  }

  /* ---------- Arrow cursor ---------- */
  var cv = document.createElement('canvas');
  cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9999;';
  document.body.appendChild(cv);
  var ctx = cv.getContext('2d'), dpr = 1;
  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  addEventListener('resize', resize); resize();

  var px = -100, py = -100, grow = 1, visible = false;
  var rootEl = document.documentElement;
  function applyCursor() { rootEl.classList.toggle('fx-cursor', cfg.cursor); cv.style.display = cfg.cursor ? '' : 'none'; }
  addEventListener('pointermove', function (e) {
    px = e.clientX; py = e.clientY;
    visible = true;
    var t = e.target.closest && e.target.closest('a,button,[role=button],summary');
    grow += ((t ? 1.7 : 1) - grow) * 0.5;
  }, { passive: true });
  document.addEventListener('mouseleave', function () { visible = false; });

  /* Arrow cursor in the palette's primary blue (--color-primary #0066cc), tip at the pointer */
  function arrow(x, y, k) {
    ctx.save();
    ctx.translate(x, y); ctx.scale(k, k);
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(0, 17); ctx.lineTo(4.4, 13.2); ctx.lineTo(7.4, 20); ctx.lineTo(10.2, 18.8);
    ctx.lineTo(7.3, 12.2); ctx.lineTo(13, 12.2); ctx.closePath();
    ctx.lineJoin = 'round'; ctx.lineWidth = 1.6; ctx.strokeStyle = '#ffffff'; ctx.stroke();
    ctx.fillStyle = '#0066cc'; ctx.fill();
    ctx.restore();
  }
  function draw() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    if (!cfg.cursor) return;
    if (visible) arrow(px, py, grow);
  }
  function loop(now) { parallax(); draw(); requestAnimationFrame(loop); }
  applyCursor();
  requestAnimationFrame(loop);

  window.HeroFX = { config: cfg, set: function (o) { for (var k in o) cfg[k] = o[k]; applyCursor(); } };
})();
