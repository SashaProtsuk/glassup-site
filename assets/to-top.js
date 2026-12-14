/* GLASS UP: кнопка «Наверх» (14.12.2026, ТЗ 4.1). Без JavaScript её нет (hidden), сайт работает. */
(function () {
  var btn = document.querySelector('.to-top');
  if (!btn || !window.requestAnimationFrame) return;
  var shown = false, queued = false, anim = 0;
  var STOP = ['wheel', 'touchstart', 'mousedown', 'keydown'];   // листают сами — стоп
  function update() {
    queued = false;
    var on = window.pageYOffset > window.innerHeight;
    if (on !== shown) { shown = on; btn.classList.toggle('is-shown', on); }
  }
  function later() {
    if (!queued) { queued = true; window.requestAnimationFrame(update); }
  }
  function stop() {
    if (anim) window.cancelAnimationFrame(anim);
    anim = 0;
    STOP.forEach(function (e) { window.removeEventListener(e, stop); });
  }
  // наверх за 0,5 с (встроенная плавная прокрутка — до 1,5 с); html без scroll-behavior: smooth
  function toTop() {
    var from = window.pageYOffset, t0 = 0;
    stop();
    if (from <= 0) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) { window.scrollTo(0, 0); return; }
    STOP.forEach(function (e) { window.addEventListener(e, stop, { passive: true }); });
    anim = window.requestAnimationFrame(function step(t) {
      if (!t0) t0 = t;
      var p = Math.min(1, (t - t0) / 500);
      var k = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(2 - 2 * p, 3) / 2;
      window.scrollTo(0, Math.round(from * (1 - k)));
      if (p < 1) anim = window.requestAnimationFrame(step); else stop();
    });
  }
  btn.hidden = false;
  update();
  window.addEventListener('scroll', later, { passive: true });
  window.addEventListener('resize', later);
  btn.addEventListener('click', function () {
    var bar = document.querySelector('.bar');   // фокус — в шапку: следующий Tab — с начала страницы
    if (bar) {
      bar.setAttribute('tabindex', '-1');
      bar.focus({ preventScroll: true });
      bar.addEventListener('blur', function () { bar.removeAttribute('tabindex'); }, { once: true });
    }
    toTop();
  });
})();
