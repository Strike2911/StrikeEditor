/* Strike Editor — project wall (3D tilted marquee) replacing the interactive reel,
   plus a site-wide premium motion layer. No dependencies. */
(function () {
  'use strict';
  var M = '/StrikeEditor/media/';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;
  document.documentElement.classList.add('sx-js');

  var P = [
    { n: 'Rabanito', c: 'rabanito-haunted-paws', v: 1, prev: 'rabanito-haunted-paws-motion', u: 'https://youtube.com/shorts/5mQlMNnqYCE', es: 'Formato corto · Diseño sonoro', en: 'Short-form · Sound design' },
    { n: 'Sara Guzo', c: 'strike-long-edit', v: 0, prev: 'strike-long-edit-motion', u: 'https://www.youtube.com/watch?v=cQZ17KRDWQ0&t=82s', es: 'Formato largo · Narrativa', en: 'Long-form · Storytelling' },
    { n: 'Poke Elle', c: 'poke-elle-edit', v: 1, prev: 'poke-elle-edit-motion', u: 'https://www.youtube.com/watch?v=AtEpxkVEJYA', es: 'Formato corto · Motion', en: 'Short-form · Motion' },
    { n: 'Nini', c: 'nini-poppy-playtime', v: 0, u: 'https://youtu.be/Hxlt1oTFUg4', es: 'Gaming · teoría y narrativa', en: 'Gaming · theory and storytelling' },
    { n: 'Rykozio', c: 'rykozio-build-rota', v: 1, es: 'League of Legends · ritmo vertical', en: 'League of Legends · vertical pacing' },
    { n: 'GuzoCollects', c: 'guzo-collector-tin', v: 0, u: 'https://youtu.be/8DqtajLYGZ4', es: 'Coleccionismo · fútbol', en: 'Collectibles · football' },
    { n: 'Megazote', c: 'megazote-roblox', v: 1, u: 'https://www.youtube.com/shorts/ZF2gdtDNE4w', es: 'Formato corto / YouTube', en: 'Short-form / YouTube' },
    { n: 'Maog', c: 'maog-terraria', v: 0, u: 'https://youtu.be/aZ5Z5jDBg2U', es: 'Gaming / Narrativa', en: 'Gaming / Storytelling' }
  ];
  var ROWS = [[3, 0, 1, 6, 5, 2, 7, 4], [2, 7, 5, 4, 1, 3, 0, 6], [6, 1, 4, 3, 7, 0, 2, 5]];
  var T = {
    es: { kicker: 'Selección en movimiento', t1: 'Muro de', t2: 'proyectos', hint: 'Pasa el cursor para ver el corte en vivo. Haz clic para abrirlo en grande.', hintT: 'Toca un proyecto para verlo en grande.', count: 'proyectos', short: 'Corto', long: 'Largo', yt: 'Ver en YouTube', close: 'Cerrar', open: 'Abrir ', fk: 'Formatos', ft1: 'Vertical', ft2: 'y horizontal', fl: 'Dos formatos, el mismo cuidado por el ritmo.', hz: 'Horizontal · Edición larga', vt: 'Vertical · Short', full: 'Ver completo' },
    en: { kicker: 'Work in motion', t1: 'Project', t2: 'wall', hint: 'Hover to preview the cut live. Click to open it full size.', hintT: 'Tap a project to watch it full size.', count: 'projects', short: 'Short', long: 'Long', yt: 'Watch on YouTube', close: 'Close', open: 'Open ', fk: 'Formats', ft1: 'Vertical', ft2: 'and horizontal', fl: 'Two formats, the same care for pacing.', hz: 'Horizontal · Long-form', vt: 'Vertical · Short', full: 'Watch full' }
  };
  function lang() { try { return localStorage.getItem('strike-language') === 'en' ? 'en' : 'es'; } catch (e) { return 'es'; } }
  var playSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>';

  /* ---------------- wall ---------------- */
  var wall, rows = [], plane, stage, mbNode, L = lang();

  function cardHTML(i, dup) {
    var p = P[i], t = T[L];
    return '<button type="button" class="sx-card' + (p.v ? ' is-v' : '') + '" data-i="' + i + '"' +
      (dup ? ' tabindex="-1" aria-hidden="true"' : ' aria-label="' + t.open + p.n + '"') + '>' +
      '<span class="sx-media">' + (p.v ? '<span class="sx-blur" style="background-image:url(' + M + p.c + '-poster.webp)"></span>' : '') +
      '<img src="' + M + p.c + '-poster.webp" alt="" loading="lazy" decoding="async"></span>' +
      '<span class="sx-shade"></span>' +
      '<span class="sx-tag">' + (p.v ? '9:16 · ' + t.short : '16:9 · ' + t.long) + '</span>' +
      '<span class="sx-meta"><span><b>' + p.n + '</b><small>' + p[L] + '</small></span><span class="sx-play">' + playSvg + '</span></span>' +
      '</button>';
  }


  function fmtCard(i, kind) {
    var p = P[i], t = T[L];
    return '<article class="sx-fmt sx-fmt-' + kind + '" data-i="' + i + '">' +
      '<div class="sx-fmt-media">' + (p.v ? '<span class="sx-blur" style="background-image:url(' + M + p.c + '-poster.webp)"></span>' : '') +
      '<video src="' + M + (p.prev || p.c) + '.mp4" poster="' + M + p.c + '-poster.webp" muted loop playsinline preload="metadata" aria-hidden="true"></video></div>' +
      '<div class="sx-fmt-shade"></div>' +
      '<div class="sx-fmt-info"><span class="sx-fmt-tag">' + (kind === 'h' ? t.hz : t.vt) + '</span>' +
      '<h4>' + p.n + '</h4><p>' + p[L] + '</p>' +
      '<div class="sx-fmt-actions"><button type="button" class="sx-fmt-play" data-open="' + i + '"><span class="sx-play">' + playSvg + '</span>' + t.full + '</button>' +
      (p.u ? '<a href="' + p.u + '" target="_blank" rel="noopener">YouTube ↗</a>' : '') + '</div></div></article>';
  }
  function formatsHTML() {
    var t = T[L];
    return '<div class="sx-formats"><div class="sx-fhead"><p class="sx-kicker">' + t.fk + '</p>' +
      '<h3 class="sx-title">' + t.ft1 + '<span>' + t.ft2 + '</span></h3><p class="sx-hint">' + t.fl + '</p></div>' +
      '<div class="sx-fgrid">' + fmtCard(1, 'h') + fmtCard(0, 'v') + '</div></div>';
  }

  function build() {
    var t = T[L];
    wall = document.createElement('section');
    wall.className = 'sx-wall';
    wall.setAttribute('aria-labelledby', 'sx-title');
    var rowsHTML = ROWS.map(function (r) {
      var a = r.map(function (i) { return cardHTML(i, false); }).join('');
      var b = r.map(function (i) { return cardHTML(i, true); }).join('');
      return '<div class="sx-row"><div class="sx-track">' + a + '</div><div class="sx-track" aria-hidden="true">' + b + '</div></div>';
    });
    // only the first row's cards stay in the tab order; others are decorative repeats
    wall.innerHTML =
      '<div class="sx-head"><div><p class="sx-kicker">' + t.kicker + '</p><h3 class="sx-title" id="sx-title">' + t.t1 + '<span>' + t.t2 + '</span></h3></div>' +
      '<div class="sx-side"><span class="sx-count"><i></i>' + String(P.length).padStart(2, '0') + ' ' + t.count + '</span><p class="sx-hint">' + (fine ? t.hint : t.hintT) + '</p></div></div>' +
      '<div class="sx-stage"><div class="sx-plane">' + rowsHTML.join('') + '</div></div>' +
      formatsHTML();
    [].forEach.call(wall.querySelectorAll('.sx-row'), function (r, k) {
      var seen = {}; [].forEach.call(r.querySelectorAll('.sx-card'), function (c) { if (k > 0 || seen[c.dataset.i]) { c.tabIndex = -1; c.setAttribute('aria-hidden', 'true'); } seen[c.dataset.i] = 1; });
    });
    wall.insertAdjacentHTML('beforeend', '<svg class="gx-svg" aria-hidden="true" style="position:absolute;width:0;height:0"><filter id="sx-mb" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="0 0"/></filter></svg>');
    mbNode = wall.querySelector('#sx-mb feGaussianBlur');
    plane = wall.querySelector('.sx-plane');
    stage = wall.querySelector('.sx-stage');
    rows = [].map.call(wall.querySelectorAll('.sx-row'), function (el, k) {
      return { el: el, x: -k * 180, dir: k % 2 ? 1 : -1, speed: 1, target: 1, w: 0 };
    });
    rows.forEach(function (r) {
      r.el.addEventListener('pointerenter', function () { r.target = .12; });
      r.el.addEventListener('pointerleave', function () { r.target = 1; });
    });
    wall.addEventListener('click', function (e) {
      var o = e.target.closest('[data-open]'); if (o) { openLB(+o.dataset.open); return; } var f = e.target.closest('.sx-fmt-media'); if (f) { openLB(+f.parentNode.dataset.i); return; } var c = e.target.closest('.sx-card'); if (c) openLB(+c.dataset.i);
    });
    if (fine) {
      wall.addEventListener('pointerover', function (e) { var c = e.target.closest('.sx-card'); if (c) preview(c, true); });
      wall.addEventListener('pointerout', function (e) { var c = e.target.closest('.sx-card'); if (c && !c.contains(e.relatedTarget)) preview(c, false); });
      stage.addEventListener('pointermove', function (e) {
        var r = stage.getBoundingClientRect();
        mouse.tx = (e.clientX - r.left) / r.width - .5; mouse.ty = (e.clientY - r.top) / r.height - .5;
      });
      stage.addEventListener('pointerleave', function () { mouse.tx = 0; mouse.ty = 0; });
    }
    wall.addEventListener('focusin', function (e) { var c = e.target.closest('.sx-card'); if (c) { var row = rows[0]; row.target = 0; } });
    wall.addEventListener('focusout', function () { rows[0].target = 1; });
    measure();
    var vio = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
      es.forEach(function (e) { var v = e.target; if (e.isIntersecting && !reduce) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } else v.pause(); });
    }, { threshold: .25 }) : null;
    [].forEach.call(wall.querySelectorAll('.sx-fmt video'), function (v) { v.muted = true; if (vio) vio.observe(v); });
  }

  function measure() { rows.forEach(function (r) { var tr = r.el.firstChild; r.w = tr ? tr.getBoundingClientRect().width : 0; }); }

  function preview(card, on) {
    var p = P[+card.dataset.i], media = card.querySelector('.sx-media'), v = media.querySelector('video');
    if (on) {
      if (!v) {
        v = document.createElement('video');
        v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
        v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
        v.src = M + (p.prev || p.c) + '.mp4';
        media.appendChild(v);
      }
      var pr = v.play(); if (pr && pr.catch) pr.catch(function () {});
      v.addEventListener('playing', function () { card.classList.add('playing'); }, { once: true });
      if (!v.paused) card.classList.add('playing');
    } else if (v) {
      v.pause(); card.classList.remove('playing');
    }
  }

  /* ---------------- lightbox ---------------- */
  var lb, lastFocus;
  function openLB(i) {
    var p = P[i], t = T[L];
    if (!lb) {
      lb = document.createElement('div'); lb.className = 'sx-lb';
      lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true');
      lb.addEventListener('click', function (e) { if (e.target === lb || e.target.closest('[data-close]')) closeLB(); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && lb.classList.contains('open')) closeLB(); });
      document.body.appendChild(lb);
    }
    lastFocus = document.activeElement;
    lb.setAttribute('aria-label', p.n);
    lb.innerHTML = '<div class="sx-lb-box"><video src="' + M + p.c + '.mp4" poster="' + M + p.c + '-poster.webp" controls autoplay playsinline></video>' +
      '<div class="sx-lb-bar"><div><b>' + p.n + '</b><small>' + p[L] + '</small></div><div class="sx-lb-actions">' +
      (p.u ? '<a href="' + p.u + '" target="_blank" rel="noopener">' + t.yt + ' ↗</a>' : '') +
      '<button type="button" data-close>' + t.close + '</button></div></div></div>';
    requestAnimationFrame(function () { lb.classList.add('open'); lb.querySelector('[data-close]').focus({ preventScroll: true }); });
    document.documentElement.style.overflow = 'hidden';
  }
  function closeLB() {
    var v = lb.querySelector('video'); if (v) v.pause();
    lb.classList.remove('open');
    document.documentElement.style.overflow = '';
    setTimeout(function () { if (!lb.classList.contains('open')) lb.innerHTML = ''; }, 500);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  /* ---------------- placement (survives React re-renders) ---------------- */
  function place() {
    var reel = document.querySelector('.work-reel');
    if (!reel) return;
    if (!wall) build();
    if (reel.nextSibling !== wall) reel.parentNode.insertBefore(wall, reel.nextSibling);
    var nl = lang();
    if (nl !== L) { L = nl; var keep = wall; wall = null; keep.remove(); build(); reel.parentNode.insertBefore(wall, reel.nextSibling); }
  }

  /* ---------------- premium motion layer ---------------- */
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('sx-in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -12% 0px' }) : null;

  function enhance() {
    if (!io || reduce) return;
    [].forEach.call(document.querySelectorAll('.section h2:not([data-sx]), .sx-title:not([data-sx])'), function (h) {
      h.dataset.sx = '1';
      if (h.getBoundingClientRect().top < innerHeight * .9) return;
      h.classList.add('sx-pre'); io.observe(h);
    });
    [].forEach.call(document.querySelectorAll('.tier-card:not([data-sx]), .collab-card:not([data-sx]), .step:not([data-sx]), .sx-head .sx-side:not([data-sx])'), function (el) {
      el.dataset.sx = '1';
      if (el.getBoundingClientRect().top < innerHeight * .9) return;
      var sib = el.parentNode ? [].indexOf.call(el.parentNode.children, el) : 0;
      el.style.setProperty('--d', Math.min(sib, 5) * 0.08 + 's');
      el.classList.add('sx-rise'); io.observe(el);
    });
  }

  // magnetic buttons + 3D tilt on project cards (fine pointers only)
  if (fine && !reduce) {
    document.addEventListener('pointermove', function (e) {
      var b = e.target.closest && e.target.closest('.button');
      if (b) {
        var r = b.getBoundingClientRect();
        b.style.setProperty('--mgx', ((e.clientX - r.left) / r.width - .5) * 10 + 'px');
        b.style.setProperty('--mgy', ((e.clientY - r.top) / r.height - .5) * 8 + 'px');
      }
      var p = e.target.closest && e.target.closest('.project');
      if (p) {
        var q = p.getBoundingClientRect();
        p.style.setProperty('--ty', (((e.clientX - q.left) / q.width - .5) * 6).toFixed(2) + 'deg');
        p.style.setProperty('--tx', (-((e.clientY - q.top) / q.height - .5) * 5).toFixed(2) + 'deg');
      }
    }, { passive: true });
    document.addEventListener('pointerout', function (e) {
      var b = e.target.closest && e.target.closest('.button');
      if (b && !b.contains(e.relatedTarget)) { b.style.setProperty('--mgx', '0px'); b.style.setProperty('--mgy', '0px'); }
      var p = e.target.closest && e.target.closest('.project');
      if (p && !p.contains(e.relatedTarget)) { p.style.setProperty('--tx', '0deg'); p.style.setProperty('--ty', '0deg'); }
    }, { passive: true });
  }

  /* ---------------- loop ---------------- */
  var mouse = { tx: 0, ty: 0, x: 0, y: 0 }, lastY = scrollY, vel = 0, last = performance.now();
  function frame(now) {
    var dt = Math.min(.05, (now - last) / 1000); last = now;
    var dy = scrollY - lastY; lastY = scrollY;
    vel += (dy / Math.max(dt, .001) - vel) * Math.min(1, dt * 6);
    document.documentElement.classList.toggle('sx-scrolled', scrollY > 40);

    if (wall && wall.isConnected && !document.documentElement.classList.contains('gate-pending')) {
      var r = wall.getBoundingClientRect();
      if (r.bottom > -200 && r.top < innerHeight + 200) {
        var p = Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight + r.height)));
        var e = 1 - Math.pow(1 - Math.min(1, p * 1.7), 3);
        mouse.x += (mouse.tx - mouse.x) * Math.min(1, dt * 4);
        mouse.y += (mouse.ty - mouse.y) * Math.min(1, dt * 4);
        var rx = 34 - 20 * e + mouse.y * -4, rz = -9 + 4 * e, sc = .86 + .14 * e, ry = mouse.x * 5;
        plane.style.transform = 'translate(-50%,-50%) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) rotateZ(' + rz.toFixed(2) + 'deg) scale(' + sc.toFixed(3) + ')';
        var boost = Math.min(6, Math.abs(vel) / 220);
        if (mbNode && !reduce) { var mb = Math.min(16, boost * 3.5); if (Math.abs(mb - (wall._mb || 0)) > .25 || (mb > .3) !== ((wall._mb || 0) > .3)) { wall._mb = mb; mbNode.setAttribute('stdDeviation', mb.toFixed(2) + ' 0'); plane.style.filter = mb > .3 ? 'url(#sx-mb)' : ''; } }
        var sdir = vel < -30 ? -1 : 1;
        rows.forEach(function (row, k) {
          row.speed += (row.target - row.speed) * Math.min(1, dt * 3);
          if (!row.w) measure();
          var base = reduce ? 0 : 34;
          row.x += row.dir * sdir * (base * row.speed + boost * 90 * row.speed) * dt;
          if (row.w) { while (row.x <= -row.w) row.x += row.w; while (row.x > 0) row.x -= row.w; }
          var par = (p - .5) * (k % 2 ? 140 : -140);
          row.el.style.transform = 'translate3d(' + (row.x + par - row.w * .25).toFixed(1) + 'px,0,0)';
        });
      }
    }
    requestAnimationFrame(frame);
  }

  function boot() {
    place(); enhance();
    var pend = false;
    var mo = new MutationObserver(function () { if (pend) return; pend = true; requestAnimationFrame(function () { pend = false; place(); enhance(); }); });
    mo.observe(document.body, { childList: true, subtree: true });
    document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.language-switch')) setTimeout(place, 60); });
    addEventListener('resize', measure);
    requestAnimationFrame(frame);
  }
  if (document.body) boot(); else document.addEventListener('DOMContentLoaded', boot);
})();
