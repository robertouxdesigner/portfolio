/* Portal PF — notebook que abre, números que contam, página que rola no navegador, carrossel */
(function () {
  var reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  /* ---------- Notebook abrindo conforme entra na tela ---------- */
  var laptop = document.querySelector('[data-pf-laptop]');
  /* ---------- Página inteira rolando no navegador ---------- */
  var box = document.querySelector('[data-pf-scroll]');
  var view = box && box.querySelector('[data-pf-view]');
  var pic = view && view.querySelector('img');
  var meter = box && box.querySelector('[data-pf-meter]');

  function frame() {
    if (laptop) {
      var r = laptop.getBoundingClientRect();
      var p = reduce ? 1 : clamp((innerHeight - r.top) / (innerHeight * 0.62), 0, 1);
      p = 1 - Math.pow(1 - p, 3);
      laptop.style.setProperty('--p', p.toFixed(3));
    }
    if (box && pic && !reduce) {
      var b = box.getBoundingClientRect();
      var t = clamp(-b.top / Math.max(1, b.height - innerHeight), 0, 1);
      var max = Math.max(0, pic.offsetHeight - view.clientHeight);
      pic.style.transform = 'translate3d(0,' + (-t * max).toFixed(1) + 'px,0)';
      if (meter) meter.style.width = (t * 100).toFixed(1) + '%';
    }
  }
  var ticking = false;
  function req() { if (!ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; frame(); }); } }
  addEventListener('scroll', req, { passive: true });
  addEventListener('resize', req);
  addEventListener('load', req);
  if (pic) pic.addEventListener('load', req);
  frame();

  /* ---------- Contadores ---------- */
  var nums = [].slice.call(document.querySelectorAll('[data-count]'));
  if (nums.length && 'IntersectionObserver' in window && !reduce) {
    nums.forEach(function (n) { n.textContent = '0'; });
    var io = new IntersectionObserver(function (list) {
      list.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        var el = e.target, to = +el.dataset.count, t0 = performance.now(), dur = 1200;
        (function step(now) {
          var k = clamp((now - t0) / dur, 0, 1);
          el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3)));
          if (k < 1) requestAnimationFrame(step);
        })(t0);
      });
    }, { threshold: 0.6 });
    nums.forEach(function (n) { io.observe(n); });
  }

  /* ---------- Carrossel com passador ---------- */
  document.querySelectorAll('[data-pf-carousel]').forEach(function (car) {
    var track = car.querySelector('.pf-track');
    var slides = [].slice.call(track.children);
    var dots = [].slice.call(car.querySelectorAll('.pf-dots button'));
    var prev = car.querySelector('[data-dir="-1"]'), next = car.querySelector('[data-dir="1"]');
    var count = car.querySelector('.pf-count'), cap = car.querySelector('.pf-caption');
    var cur = -1;
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function set(i) {
      if (i === cur) return; cur = i;
      dots.forEach(function (d, k) { if (k === i) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
      prev.disabled = i === 0; next.disabled = i === slides.length - 1;
      count.textContent = pad(i + 1) + ' / ' + pad(slides.length);
      cap.innerHTML = '<b>' + slides[i].dataset.title + '</b>' + slides[i].dataset.text;
    }
    function go(i) { i = clamp(i, 0, slides.length - 1); track.scrollTo({ left: i * track.clientWidth, behavior: reduce ? 'auto' : 'smooth' }); }
    track.addEventListener('scroll', function () { set(Math.round(track.scrollLeft / track.clientWidth)); }, { passive: true });
    prev.addEventListener('click', function () { go(cur - 1); });
    next.addEventListener('click', function () { go(cur + 1); });
    dots.forEach(function (d, k) { d.addEventListener('click', function () { go(k); }); });
    track.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); }
    });
    addEventListener('resize', function () { track.scrollTo({ left: cur * track.clientWidth, behavior: 'auto' }); });
    set(0);
  });
})();
