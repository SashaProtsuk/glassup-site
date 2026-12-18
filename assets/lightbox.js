/* GLASS UP: крупный просмотр фото (18.12.2026, решения Александра). Нажатие на фото «до/после» или «с объектов» —
   фото поверх страницы: крестик; стрелки, клавиши ← → и свайп листают фото своего блока по кругу;
   закрыть — крестик, тёмный фон, Esc, кнопка или жест «назад». Без JavaScript (или без <dialog>) — ссылка на картинку, как раньше. */
(function () {
  var dlg = document.createElement('dialog');
  if (typeof dlg.showModal !== 'function' || !window.history || !history.pushState) return;
  var T = document.documentElement.lang === 'pl'
    ? { box: 'Podgląd zdjęcia', close: 'Zamknij', prev: 'Poprzednie zdjęcie', next: 'Następne zdjęcie' }
    : { box: 'Просмотр фото', close: 'Закрыть', prev: 'Предыдущее фото', next: 'Следующее фото' };
  var SEL = 'a.ba-photo, .photo-grid a';
  var items = [], idx = 0, opener = null, isOpen = false, fromPop = false, multi = false, kbd = false, x0 = 0, y0 = 0;

  function btn(cls, label, d) {
    return '<button class="lb-btn ' + cls + '" type="button" aria-label="' + label + '" title="' + label + '">' +
      '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg></button>';
  }
  dlg.className = 'lb';
  dlg.setAttribute('aria-label', T.box);
  dlg.tabIndex = -1;   // фокус при открытии — на само окно, а не на крестик: иначе iPhone рисует вокруг крестика голубое кольцо (18.12.2026)
  dlg.innerHTML = btn('lb-close', T.close, 'M6 6l12 12M18 6L6 18') +
    '<p class="lb-info"><span class="lb-tag"></span><span class="lb-count"></span></p>' +
    '<div class="lb-stage"><img class="lb-img" alt=""></div>' +
    btn('lb-prev', T.prev, 'M15 18l-6-6 6-6') + btn('lb-next', T.next, 'M9 18l6-6-6-6');
  document.body.appendChild(dlg);
  var img = dlg.querySelector('.lb-img'), tag = dlg.querySelector('.lb-tag'), count = dlg.querySelector('.lb-count');
  var prevB = dlg.querySelector('.lb-prev'), nextB = dlg.querySelector('.lb-next');

  function show(i) {
    var n = items.length;
    idx = (i % n + n) % n;
    var a = items[idx], th = a.querySelector('img'), t = a.querySelector('.ba-tag'), full = a.href;
    img.alt = th ? th.alt : '';
    tag.textContent = t ? t.textContent : '';
    tag.className = 'lb-tag' + (t && t.classList.contains('ba-tag-after') ? ' is-after' : '');
    count.textContent = n > 1 ? (idx + 1) + ' / ' + n : '';
    prevB.hidden = nextB.hidden = n < 2;
    // пока грузится большое фото: у пар — уже загруженная маленькая копия (те же пропорции), у остальных — кружок
    var ph = a.classList.contains('ba-photo') && th && th.complete && th.naturalWidth ? (th.currentSrc || th.src) : '';
    dlg.classList.toggle('is-loading', !ph);
    if (ph) img.src = ph; else img.removeAttribute('src');
    var pre = new Image();
    pre.onload = pre.onerror = function () {
      if (isOpen && items[idx] === a) { img.src = full; dlg.classList.remove('is-loading'); }   // всё ещё то же фото (не другое с тем же номером)
    };
    pre.src = full;
    if (n > 1) new Image().src = items[(idx + 1) % n].href;   // следующее фото — заранее
  }

  function open(a) {
    var box = a.closest('.ba-list, .photo-grid');
    items = box ? Array.prototype.slice.call(box.querySelectorAll(SEL)) : [a];
    opener = a;
    isOpen = true;
    var sb = window.innerWidth - document.documentElement.clientWidth;   // полоса прокрутки на компьютере — чтобы страница не дёрнулась
    document.documentElement.classList.add('lb-open');
    if (sb > 0) document.body.style.paddingRight = sb + 'px';
    dlg.showModal();
    dlg.focus({ preventScroll: true });
    show(Math.max(0, items.indexOf(a)));
    history.pushState({ glassupLb: 1 }, '');   // «назад» закрывает просмотр, а не уводит со страницы
  }

  function close() { if (dlg.open) dlg.close(); }

  dlg.addEventListener('close', function () {   // любое закрытие: крестик, фон, Esc, «назад»
    if (!isOpen) return;
    isOpen = false;
    document.documentElement.classList.remove('lb-open');
    document.body.style.paddingRight = '';
    img.removeAttribute('src');
    dlg.classList.remove('is-loading');
    if (opener && kbd) opener.focus({ preventScroll: true });   // открыли клавишей — фокус обратно на фото; касанием и мышью — браузер сам, без голубой рамки на iPhone
    var st = history.state;
    if (!fromPop && st && st.glassupLb) history.back();
    fromPop = false;
  });
  window.addEventListener('popstate', function () {
    if (dlg.open) { fromPop = true; dlg.close(); }
  });
  dlg.addEventListener('cancel', function (e) { e.preventDefault(); close(); });   // Esc

  // нажатие мимо фото и кнопок (тёмный фон) — закрыть; по самому фото — ничего
  function onPic(e) {
    var r = img.getBoundingClientRect(), w = img.naturalWidth, h = img.naturalHeight;
    if (!w || !h) return false;
    var s = Math.min(r.width / w, r.height / h), pw = w * s, ph = h * s;
    var x = r.left + (r.width - pw) / 2, y = r.top + (r.height - ph) / 2;
    return e.clientX >= x && e.clientX <= x + pw && e.clientY >= y && e.clientY <= y + ph;
  }
  dlg.addEventListener('click', function (e) {
    if (e.target.closest('.lb-prev')) show(idx - 1);
    else if (e.target.closest('.lb-next')) show(idx + 1);
    else if (e.target.closest('.lb-close') || !(e.target === img && onPic(e))) close();
  });
  dlg.addEventListener('keydown', function (e) {
    if (items.length < 2) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(idx - 1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); show(idx + 1); }
  });

  // свайп одним пальцем влево / вправо; двумя пальцами (увеличение) — не листаем
  dlg.addEventListener('touchstart', function (e) {
    if (e.touches.length === 1) { multi = false; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }
    else multi = true;
  }, { passive: true });
  dlg.addEventListener('touchend', function (e) {
    if (multi || e.touches.length || items.length < 2) return;
    if (window.visualViewport && window.visualViewport.scale > 1.01) return;   // фото увеличено пальцами — двигаем его, а не листаем
    var t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0;
    if (Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(dy)) show(idx + (dx < 0 ? 1 : -1));
  }, { passive: true });

  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;   // в новой вкладке — как раньше
    var a = e.target.closest ? e.target.closest(SEL) : null;
    if (!a || dlg.contains(a)) return;
    e.preventDefault();
    kbd = e.detail === 0;   // клик от клавиши Enter — detail 0
    open(a);
  });
})();
