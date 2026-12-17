/* Parallax entre seções */
(function () {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  var hero = document.querySelector('.hero-mono');
  var word = hero.querySelector('.hero-wordmark'), person = hero.querySelector('.hero-person');
  var front = hero.querySelectorAll('.hero-lead,.hero-cta');
  var blocks = [].slice.call(document.querySelectorAll('.after-hero .tile-inner'));
  var phone = matchMedia('(max-width:600px)'), y = scrollY;
  /* hero mais alta que a janela: só prende depois de mostrar o rodapé dela */
  function fit() { hero.style.top = Math.min(0, innerHeight - hero.offsetHeight) + 'px'; }
  addEventListener('resize', fit); addEventListener('load', fit); fit();
  person.style.transformOrigin = '50% 100%';
  (function loop() {
    y += (scrollY - y) * 0.12;
    var p = Math.max(0, Math.min(1, y / hero.offsetHeight)), k = phone.matches ? 0 : p;
    word.style.translate = '0 ' + (k * 140).toFixed(1) + 'px';
    person.style.scale = (1 - k * 0.08).toFixed(4);
    front.forEach(function (el) { el.style.translate = '0 ' + (-k * 90).toFixed(1) + 'px'; });
    blocks.forEach(function (el) {
      var t = el.parentNode.getBoundingClientRect().top / innerHeight;
      el.style.translate = '0 ' + (Math.max(0, Math.min(1, t)) * (phone.matches ? 30 : 90)).toFixed(1) + 'px';
    });
    requestAnimationFrame(loop);
  })();
})();
