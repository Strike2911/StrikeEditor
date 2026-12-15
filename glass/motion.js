/* Strike Editor — "Wrapped" motion layer: film grain, a type marquee whose motion blur follows
   scroll speed, directional motion-blur entrances for accent lines, and a blurred roll on prices. */
(function () {
  'use strict';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var NS = 'http://www.w3.org/2000/svg';
  var svg, fid = 0;

  function lang() { try { return localStorage.getItem('strike-language') === 'en' ? 'en' : 'es'; } catch (e) { return 'es'; } }

  /* ---------- SVG filters (true directional gaussian = motion blur) ---------- */
  function filter(sx, sy) {
    if (!svg) {
      svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'gx-svg'); svg.setAttribute('aria-hidden', 'true');
      document.body.appendChild(svg);
    }
    var id = 'gxmb' + (++fid);
    var f = document.createElementNS(NS, 'filter');
    f.setAttribute('id', id); f.setAttribute('x', '-30%'); f.setAttribute('y', '-30%'); f.setAttribute('width', '160%'); f.setAttribute('height', '160%');
    f.setAttribute('color-interpolation-filters', 'sRGB');
    var g = document.createElementNS(NS, 'feGaussianBlur'); g.setAttribute('stdDeviation', sx + ' ' + sy);
    f.appendChild(g); svg.appendChild(f);
    return { id: id, node: f, blur: g, set: function (x, y) { g.setAttribute('stdDeviation', x.toFixed(2) + ' ' + y.toFixed(2)); } };
  }

  /* ---------- grain ---------- */
  function grain() {
    var c = document.createElement('canvas'); c.width = c.height = 220;
    var x = c.getContext('2d'), d = x.createImageData(220, 220);
    for (var i = 0; i < d.data.length; i += 4) { var v = Math.random(); var c = v > .5 ? 255 : 0; d.data[i] = d.data[i + 1] = d.data[i + 2] = c; d.data[i + 3] = Math.abs(v - .5) * 2 * 120; }
    x.putImageData(d, 0, 0);
    var el = document.createElement('div'); el.className = 'gx-grain'; el.setAttribute('aria-hidden', 'true');
    el.style.backgroundImage = 'url(' + c.toDataURL() + ')';
    document.body.appendChild(el);
  }

  /* ---------- directional motion-blur entrance ---------- */
  function mbIn(el, dx, dy, delay) {
    if (reduce || el.dataset.gxmb) return;
    el.dataset.gxmb = '1';
    var f = filter(Math.abs(dx) * .45, Math.abs(dy) * .45);
    var t0 = null, D = 900;
    el.style.filter = 'url(#' + f.id + ')';
    el.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
    el.style.opacity = '0';
    function step(now) {
      if (t0 === null) t0 = now + (delay || 0);
      var k = Math.max(0, Math.min(1, (now - t0) / D));
      var e = 1 - Math.pow(1 - k, 4);
      var sp = (1 - e) * (1 - e);
      f.set(Math.abs(dx) * .45 * sp, Math.abs(dy) * .45 * sp);
      el.style.transform = 'translate(' + (dx * (1 - e)).toFixed(1) + 'px,' + (dy * (1 - e)).toFixed(1) + 'px)';
      el.style.opacity = String(Math.min(1, k * 2.2));
      if (k < 1) requestAnimationFrame(step);
      else { el.style.filter = ''; el.style.transform = ''; el.style.opacity = ''; f.node.remove(); }
    }
    requestAnimationFrame(step);
  }
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      mbIn(e.target, -90, 0, 120);
    });
  }, { rootMargin: '0px 0px -15% 0px' }) : null;
  function watchAccents() {
    if (!io) return;
    [].forEach.call(document.querySelectorAll('.section h2 em:not([data-gxw]), .contact h2 em:not([data-gxw]), .sx-title span:not([data-gxw])'), function (el) {
      el.dataset.gxw = '1';
      if (el.getBoundingClientRect().top < innerHeight * .85) return;
      el.style.opacity = '0';
      io.observe(el);
    });
  }

  /* ---------- price roll: vertical motion blur whenever the estimate changes ---------- */
  var lastPrice = '';
  function watchPrice() {
    var p = document.querySelector('.price-number');
    if (!p || p.dataset.gxp) return;
    p.dataset.gxp = '1'; lastPrice = p.textContent;
    new MutationObserver(function () {
      if (p.textContent === lastPrice || reduce) return;
      lastPrice = p.textContent;
      var f = filter(0, 14), t0 = null;
      p.style.filter = 'url(#' + f.id + ')';
      (function step(now) {
        if (t0 === null) t0 = now;
        var k = Math.min(1, (now - t0) / 420), e = 1 - Math.pow(1 - k, 3);
        f.set(0, 14 * (1 - e));
        p.style.transform = 'translateY(' + (-18 * (1 - e)).toFixed(1) + 'px)';
        if (k < 1) requestAnimationFrame(step); else { p.style.filter = ''; p.style.transform = ''; f.node.remove(); }
      })(performance.now());
    }).observe(p, { childList: true, characterData: true, subtree: true });
  }

  /* ---------- type marquee ---------- */
  var W = {
    es: [['Edición', 'Motion', 'Narrativa', 'Retención', 'Diseño sonoro', 'Color'], ['Shorts', 'Long-form', 'Gaming', 'Streamers', 'Coleccionismo'], ['Rabanito', 'Sara Guzo', 'Poke Elle', 'Nini', 'Maog', 'Megazote', 'Rykozio', 'GuzoCollects']],
    en: [['Editing', 'Motion', 'Storytelling', 'Retention', 'Sound design', 'Color'], ['Shorts', 'Long-form', 'Gaming', 'Streamers', 'Collectibles'], ['Rabanito', 'Sara Guzo', 'Poke Elle', 'Nini', 'Maog', 'Megazote', 'Rykozio', 'GuzoCollects']]
  };
  var mq = null, mqLang = null, rows = [], mf = null, mbLast = -1;
  function buildMarquee() {
    var L = lang();
    var html = W[L].map(function (words) {
      var seq = words.map(function (w) { return '<span>' + w + '</span>'; }).join('');
      var tr = '<div class="gx-mtrack">' + seq + seq + '</div>';
      return '<div class="gx-mrow">' + tr + '<div class="gx-mtrack" aria-hidden="true">' + seq + seq + '</div></div>';
    }).join('');
    var el = document.createElement('div');
    el.className = 'gx-marquee'; el.setAttribute('role', 'presentation');
    el.innerHTML = html;
    if (!mf) mf = filter(0, 0);
    mbLast = -1;
    mqLang = L;
    return el;
  }
  function placeMarquee() {
    var ref = document.querySelector('.section[data-label=REFERENCIAS], .section[data-label=REFERENCES]');
    if (!ref) return;
    if (!mq || mqLang !== lang()) {
      if (mq) mq.remove();
      mq = buildMarquee();
      rows = [].map.call(mq.querySelectorAll('.gx-mrow'), function (r, k) { return { el: r, x: -k * 260, dir: k % 2 ? 1 : -1, w: 0 }; });
    }
    if (ref.previousSibling !== mq) ref.parentNode.insertBefore(mq, ref);
  }

  /* ---------- loop ---------- */
  var lastY = scrollY, vel = 0, last = performance.now();
  function loop(now) {
    var dt = Math.min(.05, (now - last) / 1000); last = now;
    var dy = scrollY - lastY; lastY = scrollY;
    vel += (dy / Math.max(dt, .001) - vel) * Math.min(1, dt * 8);
    if (mq && mq.isConnected) {
      var r = mq.getBoundingClientRect();
      if (r.bottom > -100 && r.top < innerHeight + 100) {
        var boost = Math.min(9, Math.abs(vel) / 160);
        var sd = vel < -20 ? -1 : 1;
        rows.forEach(function (row) {
          if (!row.w) row.w = row.el.firstChild.getBoundingClientRect().width;
          row.x += row.dir * sd * (reduce ? 0 : (40 + boost * 160)) * dt;
          if (row.w) { while (row.x <= -row.w) row.x += row.w; while (row.x > 0) row.x -= row.w; }
          row.el.style.transform = 'translate3d(' + row.x.toFixed(1) + 'px,0,0)';
        });
        var mb = reduce ? 0 : Math.min(26, boost * 3.2);
        if (Math.abs(mb - mbLast) > .25 || (mb < .3) !== (mbLast < .3)) {
          mbLast = mb; mf.set(mb, 0);
          mq.style.filter = mb < .3 ? '' : 'url(#' + mf.id + ')';   // no filter at rest: text stays sharp and cheap
        }
      }
    }
    requestAnimationFrame(loop);
  }

  function boot() {
    grain();
    placeMarquee(); watchAccents(); watchPrice();
    var pend = false;
    new MutationObserver(function () { if (pend) return; pend = true; requestAnimationFrame(function () { pend = false; placeMarquee(); watchAccents(); watchPrice(); }); }).observe(document.body, { childList: true, subtree: true });
    document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.language-switch')) setTimeout(placeMarquee, 80); });
    addEventListener('resize', function () { rows.forEach(function (r) { r.w = 0; }); });
    requestAnimationFrame(loop);
  }
  if (document.body) boot(); else document.addEventListener('DOMContentLoaded', boot);
})();
