/* Strike Editor — language gate: hanging-light canopy (WebGL point cloud), falling petals,
   cursor push/glow, virtual scroll fly-through, hover dispersal. Blue palette. No dependencies. */
(function () {
  'use strict';
  var root = document.documentElement;
  if (!root.classList.contains('gate-pending')) return;

  var LANG_KEY = 'strike-language', SEEN_KEY = 'strike-gate-seen';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches;
  var prev = window.__strikePrevLang || null;

  /* ---------- DOM ---------- */
  var arrow = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16M14 6l6 6-6 6"/></svg>';
  var gate = document.createElement('div');
  gate.id = 'sgate';
  gate.setAttribute('role', 'dialog');
  gate.setAttribute('aria-modal', 'true');
  gate.setAttribute('aria-labelledby', 'sg-title');
  gate.innerHTML =
    '<div class="sg-stage" aria-hidden="true"><canvas class="sg-gl"></canvas><canvas class="sg-bloom"></canvas></div>' +
    '<div class="sg-rays" aria-hidden="true"><i></i><i></i><i></i></div>' +
    '<canvas class="sg-petals" aria-hidden="true"></canvas>' +
    '<div class="sg-vig" aria-hidden="true"></div><div class="sg-grain" aria-hidden="true"></div>' +
    '<div class="sg-ui">' +
      '<header class="sg-head"><span class="sg-logo"><i></i>Strike Editor</span><span class="sg-meta" lang="en">Video editor · Motion design</span></header>' +
      '<section class="sg-hero">' +
        '<p class="sg-kicker"><span></span>Portafolio · Portfolio<span></span></p>' +
        '<h1 id="sg-title" aria-label="Strike">STRIKE</h1>' +
        '<p class="sg-cap"><span lang="es">Elige tu idioma para entrar.</span><span lang="en">Choose your language to enter.</span></p>' +
        '<div class="sg-choices">' +
          '<button type="button" class="sg-go" data-lang="es" lang="es" data-last="Última vez"><span class="sg-go-t"><small>ES</small>Español</span><span class="sg-go-c">' + arrow + '</span></button>' +
          '<button type="button" class="sg-go" data-lang="en" lang="en" data-last="Last time"><span class="sg-go-t"><small>EN</small>English</span><span class="sg-go-c">' + arrow + '</span></button>' +
        '</div>' +
      '</section>' +
      '<div class="sg-left">Lima <b>/</b> Remoto · Remote</div>' +
      '<div class="sg-corner"><span lang="es">Scroll para recorrer</span><i></i><span lang="en">Scroll to wander</span></div>' +
    '</div>' +
    '<div class="sg-loader"><span></span></div>';

  function mount() {
    document.body.appendChild(gate);
    start();
  }

  /* ---------- helpers ---------- */
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function hex(h) { var n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
  function mixc(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  /* ---------- state ---------- */
  var state = {
    t: 0, camZ: 0, drift: 0, scroll: 0, scrollEase: 0, vel: 0,
    auto: 1, autoEase: 1, hover: false, hoverP: 0, chosen: false, exitBoost: 0,
    intro: 0, mx: 0, my: 0, ax: 0, ay: 0, mOn: 0, mOnEase: 0, gust: 0,
    pmx: .5, pmy: .5, spx: .5, spy: .5, alive: true, started: false
  };

  function start() {
    var buttons = gate.querySelectorAll('.sg-go');
    if (prev) for (var i = 0; i < buttons.length; i++) if (buttons[i].dataset.lang === prev) buttons[i].classList.add('sg-last');

    for (var j = 0; j < buttons.length; j++) (function (b) {
      b.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch') startHover(); });
      b.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch') stopHover(); });
      b.addEventListener('focus', function () { if (!coarse) startHover(); });
      b.addEventListener('blur', stopHover);
      b.addEventListener('click', function () { choose(b.dataset.lang, b); });
    })(buttons[j]);

    gate.addEventListener('pointermove', function (e) {
      state.mx = e.clientX / innerWidth; state.my = e.clientY / innerHeight;
      state.pmx = state.mx; state.pmy = state.my;
      if (e.pointerType !== 'touch') state.mOn = 1;
    });
    gate.addEventListener('pointerleave', function () { state.mOn = 0; });

    // virtual scroll: wheel, touch, keys
    gate.addEventListener('wheel', function (e) {
      e.preventDefault();
      var d = e.deltaMode === 1 ? e.deltaY * 40 : e.deltaY;
      state.scroll += clamp(d, -400, 400);
    }, { passive: false });
    var ty = null;
    gate.addEventListener('touchstart', function (e) { ty = e.touches[0].clientY; }, { passive: true });
    gate.addEventListener('touchmove', function (e) {
      if (ty == null) return;
      var y = e.touches[0].clientY; state.scroll += (ty - y) * 4; ty = y;
    }, { passive: true });
    gate.addEventListener('touchend', function () { ty = null; });
    document.addEventListener('keydown', onKey);

    initGL();
    initPetals();
    initGrain();
    requestAnimationFrame(frame);

    setTimeout(function () {
      gate.querySelector('.sg-loader').classList.add('gone');
      state.started = true;
      setTimeout(function () { gate.classList.add('sg-on'); }, reduce ? 200 : 900);
    }, 450);
  }

  function onKey(e) {
    if (!state.alive) return;
    if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') { state.scroll += 120; }
    else if (e.key === 'ArrowUp' || e.key === 'PageUp') { state.scroll -= 120; }
  }

  function startHover() { if (state.chosen) return; state.hover = true; state.auto = 0; }
  function stopHover() { if (state.chosen) return; state.hover = false; state.auto = 1; }

  /* ---------- choose language & hand off to the site ---------- */
  function choose(lang, btn) {
    if (state.chosen) return;
    state.chosen = true; state.hover = true; state.auto = 0;
    if (btn) btn.classList.add('sg-picked');
    try { localStorage.setItem(LANG_KEY, lang); } catch (e) {}
    try { sessionStorage.setItem(SEEN_KEY, '1'); } catch (e) {}
    root.lang = lang;
    setTimeout(function () { gate.classList.add('sg-leaving'); state.exitBoost = 1; }, 380);
    setTimeout(function () { enter(lang, 0); }, reduce ? 300 : 1150);
  }

  function enter(lang, tries) {
    var b = document.querySelector('.language-gate .language-options button[lang="' + lang + '"]');
    var ready = b && Object.keys(b).some(function (k) { return k.indexOf('__reactProps') === 0 || k.indexOf('__reactEvents') === 0; });
    if (ready) {
      b.click();
      requestAnimationFrame(function () { root.classList.remove('gate-pending'); finish(); });
    } else if (!document.querySelector('.language-gate') && document.querySelector('.site-shell')) {
      root.classList.remove('gate-pending'); finish();
    } else if (tries < 60) {
      setTimeout(function () { enter(lang, tries + 1); }, 100);
    } else {
      location.reload();
    }
  }

  function finish() {
    gate.classList.add('sg-out');
    setTimeout(function () {
      state.alive = false;
      document.removeEventListener('keydown', onKey);
      if (G.gl) { var ext = G.gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext(); }
      gate.remove();
    }, 1100);
  }

  /* ======================= WebGL canopy ======================= */
  var G = { gl: null };
  var VS = [
    'attribute vec3 aPos; attribute vec3 aCol; attribute vec4 aA; attribute vec3 aDisp;',
    'uniform mat4 uProj; uniform mat4 uView; uniform float uTime, uCamZ, uLt, uDisp, uIntro, uPx, uAspect; uniform vec3 uMouse;',
    'varying vec3 vCol; varying float vA, vType, vSeed, vHover, vD;',
    'void main(){',
    ' float size=aA.x, seed=aA.y, type=aA.z, hang=aA.w;',
    ' vec3 p=aPos;',
    ' p.z = mod(p.z - uCamZ + 3.0, uLt) - uLt + 3.0;',
    ' p.x += sin(uTime*0.7 + seed*6.2831 + p.z*0.15)*0.06*hang;',
    ' p.z += cos(uTime*0.5 + seed*9.0)*0.03*hang;',
    ' float d = clamp(uDisp*1.45 - seed*0.45, 0.0, 1.0); d = d*d*(3.0-2.0*d);',
    ' vec3 dp = aDisp + vec3(sin(uTime*0.35+seed*30.0), cos(uTime*0.28+seed*17.0), 0.0)*0.6;',
    ' vec4 vw = uView*vec4(p,1.0);',
    ' vec3 pos = mix(vw.xyz, dp, d);',
    ' vec4 clip = uProj*vec4(pos,1.0);',
    ' vec2 ndc = clip.xy/clip.w;',
    ' vec2 dv = ndc - uMouse.xy; dv.x *= uAspect;',
    ' float dist = length(dv);',
    ' float h = exp(-dist*dist/0.03)*uMouse.z;',
    ' float isLeaf = step(0.5,type)*step(type,1.5);',
    ' ndc += (dv/max(dist,0.001))*vec2(1.0/uAspect,1.0)*h*0.085*(1.0-d)*(1.0-0.6*isLeaf);',
    ' clip.xy = ndc*clip.w;',
    ' gl_Position = clip;',
    ' float depth = -pos.z;',
    ' float fog = 1.0 - smoothstep(7.0, uLt-12.0, depth);',
    ' float nearF = smoothstep(0.4, 2.6, depth);',
    ' float bloom = mix(0.5, 1.0, 1.0 - smoothstep(8.0, 34.0, depth));',
    ' float it = clamp(uIntro*1.6 - seed*0.6, 0.0, 1.0); it = it*it*(3.0-2.0*it);',
    ' float s = size*bloom*it;',
    ' float orb = mix(0.1, 0.42, pow(fract(seed*7.13), 2.0))*(1.0-isLeaf);',
    ' s = mix(s, orb, d);',
    ' gl_PointSize = clamp(s*uProj[1][1]*uPx/max(depth,0.1), 0.0, 150.0);',
    ' float keep = (1.0-isLeaf)*step(fract(seed*13.7), 0.42);',
    ' vA = fog*nearF*mix(1.0, keep, d)*it;',
    ' vCol = aCol; vType = type; vSeed = seed; vHover = h*(1.0-d); vD = d;',
    '}'
  ].join('\n');
  var FS = [
    '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif',
    'uniform float uTime;',
    'varying vec3 vCol; varying float vA, vType, vSeed, vHover, vD;',
    'float blob(vec2 uv, vec2 c, float r){ return smoothstep(r, r*0.5, length(uv-c)); }',
    'void main(){',
    ' vec2 uv = gl_PointCoord*2.0-1.0; uv.y = -uv.y;',
    ' float leaf = step(0.5,vType)*step(vType,1.5);',
    ' float rot = leaf*(vSeed*25.13 - 6.283) + sin(vSeed*10.0 + uTime*(0.4+vSeed))*0.3*(1.0-vD);',
    ' float c = cos(rot), s = sin(rot); uv = mat2(c,-s,s,c)*uv;',
    ' vec3 col = vCol; float a = 0.0; float glow = 0.0;',
    ' if (vType < 0.5) {',
    '   float b1 = blob(uv*vec2(1.0,1.12), vec2(0.0,0.2), 0.62);',
    '   float b2 = blob(uv, vec2(-0.33,-0.2), 0.46);',
    '   float b3 = blob(uv, vec2(0.33,-0.2), 0.46);',
    '   a = max(b1, max(b2, b3));',
    '   float core = smoothstep(0.5, 0.0, length(uv-vec2(0.0,-0.12)));',
    '   col = mix(col, min(col*1.3+0.15, vec3(1.0)), core*0.55);',
    '   glow = exp(-dot(uv,uv)*2.2)*0.28;',
    ' } else if (vType < 1.5) {',
    '   float w = 0.44*(1.0-uv.y*uv.y);',
    '   a = smoothstep(w, w-0.1, abs(uv.x))*step(abs(uv.y),1.0)*0.92;',
    '   col *= 0.75 + 0.35*smoothstep(0.05,0.0,abs(uv.x)) + 0.25*(uv.y*0.5+0.5);',
    ' } else {',
    '   float r2 = dot(uv,uv);',
    '   float tw = 0.65 + 0.35*sin(uTime*(1.5+vSeed*3.0) + vSeed*40.0);',
    '   a = (exp(-r2*38.0) + 0.3*exp(-r2*4.0) + 0.5*(exp(-abs(uv.x)*26.0)*exp(-abs(uv.y)*3.2) + exp(-abs(uv.y)*26.0)*exp(-abs(uv.x)*3.2)))*tw;',
    '   a = min(a, 1.0);',
    ' }',
    ' float r = length(uv);',
    ' float bok = smoothstep(1.0, 0.82, r)*(0.45 + 0.55*smoothstep(0.45, 0.92, r));',
    ' a = mix(a, bok*0.9, vD);',
    ' glow = mix(glow, exp(-r*r*1.8)*0.35, vD);',
    ' col *= 1.0 + vHover*mix(2.4, 0.5, leaf);',
    ' col = mix(col, col*1.25 + vec3(0.04,0.06,0.12), vD);',
    ' float alpha = a*vA;',
    ' gl_FragColor = vec4(col*(alpha + glow*vA), alpha*0.92);',
    '}'
  ].join('\n');

  function buildCloud(mobile) {
    var R = rng(2911);
    var Lt = 66;
    var palettes = [
      { w: .30, top: hex('#B8CBFF'), tip: hex('#5872F5') }, // wisteria blue
      { w: .22, top: hex('#A9B4FF'), tip: hex('#3E43C8') }, // indigo
      { w: .18, top: hex('#9DBBFF'), tip: hex('#2450F0') }, // brand blue
      { w: .14, top: hex('#B3E2FF'), tip: hex('#2F7FD6') }, // ice cyan
      { w: .16, top: hex('#CDBDFF'), tip: hex('#6A4BE0') }  // lilac accent
    ];
    var leafCols = [hex('#1A2A6E'), hex('#22337A'), hex('#2A2468'), hex('#163558'), hex('#1E1F55')];
    var sparkCols = [hex('#EAF1FF'), hex('#A8D8FF'), hex('#C9C2FF')];
    function pickPal() { var r = R(), acc = 0; for (var i = 0; i < palettes.length; i++) { acc += palettes[i].w; if (r <= acc) return palettes[i]; } return palettes[0]; }

    var data = [];
    function push(x, y, z, col, size, seed, type, hang) {
      var dx = (R() * 2 - 1) * 24, dy = (R() * 2 - 1) * 14, dz = -7 - R() * 34;
      data.push(x, y, z, col[0], col[1], col[2], size, seed, type, hang, dx, dy, dz);
    }

    var racemes = mobile ? 520 : 900;
    for (var k = 0; k < racemes; k++) {
      var sgn = R() < .5 ? -1 : 1;
      var th = sgn * Math.pow(R(), .85) * 1.98;
      var rad = 6.4 + R() * 3.6;
      var ax = Math.sin(th) * rad * 1.5;
      var ay = Math.cos(th) * rad * .78 + 1.4;
      var az = -R() * Lt;
      var len = 1.6 + R() * 3.8;
      if (Math.abs(ax) < 7.5 && ay - len < 1.6) len = Math.max(.9, ay - 1.6);
      var pal = pickPal();
      var wid = .2 + .1 * len * (.6 + R() * .5);
      var n = Math.round(14 + len * 6);
      var bend = (R() * 2 - 1) * .35;
      for (var i = 0; i < n; i++) {
        var t = (i + R() * .6) / n;
        var r = wid * Math.pow(1 - t, .75) + .03;
        var a = R() * 6.2832;
        var x = ax + Math.cos(a) * r + bend * t * t;
        var y = ay - t * len;
        var z = az + Math.sin(a) * r;
        var c = mixc(pal.top, pal.tip, Math.pow(t, 1.15));
        var b = .82 + R() * .3; c = [c[0] * b, c[1] * b, c[2] * b];
        var sz = (.22 + .16 * (1 - t)) * (.8 + R() * .45);
        push(x, y, z, c, sz, R(), 0, t * len);
      }
      // foliage around the anchor
      var nl = mobile ? 5 : 8;
      for (var l = 0; l < nl; l++) {
        var lc = leafCols[(R() * leafCols.length) | 0];
        var lb = .55 + R() * .6;
        push(ax + (R() * 2 - 1) * 1.1, ay + .1 + (R() * 2 - 1) * .6 + .35, az + (R() * 2 - 1) * 1.1,
          [lc[0] * lb, lc[1] * lb, lc[2] * lb], .38 + R() * .42, R(), 1, .4);
      }
    }
    // canopy ceiling fill
    var fill = mobile ? 1600 : 3000;
    for (var f = 0; f < fill; f++) {
      var th2 = (R() * 2 - 1) * 2.05, rad2 = 8.2 + R() * 3.4;
      var lc2 = leafCols[(R() * leafCols.length) | 0], lb2 = .45 + R() * .5;
      var isBloom = R() < .22;
      if (isBloom) {
        var p2 = pickPal(), cc = mixc(p2.top, p2.tip, R() * .6);
        push(Math.sin(th2) * rad2 * 1.5, Math.cos(th2) * rad2 * .78 + 1.6, -R() * Lt, cc, .2 + R() * .14, R(), 0, .3);
      } else {
        push(Math.sin(th2) * rad2 * 1.5, Math.cos(th2) * rad2 * .78 + 1.6, -R() * Lt, [lc2[0] * lb2, lc2[1] * lb2, lc2[2] * lb2], .45 + R() * .5, R(), 1, .2);
      }
    }
    // sparkles / fireflies
    var sp = mobile ? 400 : 800;
    for (var s = 0; s < sp; s++) {
      var th3 = (R() * 2 - 1) * 2.1, rad3 = 3.5 + R() * 7.5;
      var sc = sparkCols[(R() * sparkCols.length) | 0];
      push(Math.sin(th3) * rad3 * 1.5, Math.cos(th3) * rad3 * .78 + 1.0, -R() * Lt, sc, .12 + R() * .16, R(), 2, 1.2);
    }
    return { arr: new Float32Array(data), count: data.length / 13, Lt: Lt };
  }

  function initGL() {
    var cv = gate.querySelector('.sg-gl');
    var gl = null;
    try { gl = cv.getContext('webgl', { antialias: false, alpha: false, depth: false, premultipliedAlpha: false, powerPreference: 'high-performance' }); } catch (e) {}
    if (!gl) return;
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; } return s; }
    var vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
    if (!vs || !fs) return;
    var pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(pr)); return; }
    gl.useProgram(pr);
    var mobile = innerWidth < 820 || (navigator.hardwareConcurrency || 8) <= 4;
    var cloud = buildCloud(mobile);
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, cloud.arr, gl.STATIC_DRAW);
    var st = 13 * 4;
    [['aPos', 3, 0], ['aCol', 3, 3], ['aA', 4, 6], ['aDisp', 3, 10]].forEach(function (a) {
      var loc = gl.getAttribLocation(pr, a[0]); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, a[1], gl.FLOAT, false, st, a[2] * 4);
    });
    var U = {};
    ['uProj', 'uView', 'uTime', 'uCamZ', 'uLt', 'uDisp', 'uIntro', 'uPx', 'uAspect', 'uMouse'].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
    gl.uniform1f(U.uLt, cloud.Lt);
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0.012, 0.016, 0.035, 1);
    G.gl = gl; G.cv = cv; G.U = U; G.count = cloud.count; G.mobile = mobile;
    G.bloom = gate.querySelector('.sg-bloom'); G.bctx = G.bloom.getContext('2d');
    G.canFilter = G.bctx && 'filter' in G.bctx;
    resizeGL();
    addEventListener('resize', resizeGL);
  }

  function resizeGL() {
    if (!G.gl) return;
    var dpr = Math.min(window.devicePixelRatio || 1, G.mobile ? 1.25 : 1.4);
    var w = innerWidth, h = innerHeight;
    G.cv.width = Math.round(w * dpr); G.cv.height = Math.round(h * dpr);
    G.gl.viewport(0, 0, G.cv.width, G.cv.height);
    G.bloom.width = Math.max(1, Math.round(w / 6)); G.bloom.height = Math.max(1, Math.round(h / 6));
    G.aspect = w / h;
  }

  function persp(fovDeg, aspect, near, far) {
    var f = 1 / Math.tan(fovDeg * Math.PI / 360), nf = 1 / (near - far);
    return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
  }
  function viewMat(rx, ry, ty) {
    var cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry);
    // R = Rx * Ry, then translate y
    return new Float32Array([
      cy, sx * sy, -cx * sy, 0,
      0, cx, sx, 0,
      sy, -sx * cy, cx * cy, 0,
      0, -ty * cx, -ty * sx, 1
    ]);
  }

  /* ======================= petals (2D) ======================= */
  var P = { ctx: null, list: [], sprites: [], alpha: 0 };
  var PETAL_COLS = [['#2457ff', '#c9d6ff'], ['#4a55e0', '#dfe3ff'], ['#3f8fe0', '#cfeaff'], ['#6a5cff', '#d9d3ff'], ['#7c4ad0', '#e3d2ff']];
  var BLURS = [0, 1.5, 4, 8];
  function makeSprite(deep, light, blur) {
    var S = 64, pad = 20, c = document.createElement('canvas');
    c.width = c.height = S + pad * 2;
    var x = c.getContext('2d');
    x.translate(c.width / 2, c.height / 2);
    if (blur && 'filter' in x) x.filter = 'blur(' + blur + 'px)';
    var s = S / 2;
    var g = x.createLinearGradient(0, -s, 0, s); g.addColorStop(0, light); g.addColorStop(1, deep);
    x.fillStyle = g;
    x.beginPath();
    x.moveTo(0, s * .95);
    x.bezierCurveTo(s * .95, s * .45, s * .62, -s * .62, s * .04, -s * .88);
    x.lineTo(0, -s * .76);
    x.lineTo(-s * .04, -s * .88);
    x.bezierCurveTo(-s * .62, -s * .62, -s * .95, s * .45, 0, s * .95);
    x.fill();
    return c;
  }
  function initPetals() {
    var cv = gate.querySelector('.sg-petals');
    P.cv = cv; P.ctx = cv.getContext('2d');
    for (var i = 0; i < PETAL_COLS.length; i++) {
      P.sprites[i] = BLURS.map(function (b) { return makeSprite(PETAL_COLS[i][0], PETAL_COLS[i][1], b); });
    }
    resizePetals();
    addEventListener('resize', resizePetals);
  }
  function newPetal(initial) {
    var z = Math.random();
    return {
      z: z, size: 9 + z * z * 44,
      x: Math.random() * innerWidth,
      y: initial ? Math.random() * innerHeight : -60 - Math.random() * 270,
      vy: 18 + z * 46 + Math.random() * 10, vx: 0,
      amp: 14 + Math.random() * 30, sw: .5 + Math.random() * .9, ph: Math.random() * 6.28,
      rot: Math.random() * 6.28, spin: (Math.random() * 2 - 1) * .8,
      flip: Math.random() * 6.28, fs: 1.2 + Math.random() * 2.2,
      col: (Math.random() * PETAL_COLS.length) | 0,
      blur: z > .88 ? 3 : z > .72 ? 2 : z < .12 ? 1 : 0
    };
  }
  function resizePetals() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    P.cv.width = innerWidth * dpr; P.cv.height = innerHeight * dpr;
    P.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var n = Math.round(clamp(innerWidth * innerHeight / 18000, 30, 80));
    if (reduce) n = Math.round(n / 3);
    while (P.list.length < n) P.list.push(newPetal(true));
    P.list.length = n;
  }
  function drawPetals(dt) {
    var c = P.ctx, W = innerWidth, H = innerHeight;
    c.clearRect(0, 0, W, H);
    state.spx += (state.pmx - state.spx) * Math.min(1, dt * 3);
    state.spy += (state.pmy - state.spy) * Math.min(1, dt * 3);
    var gt = state.hover ? 1 : 0;
    state.gust += (gt - state.gust) * Math.min(1, dt * 2.5);
    var g = state.gust, cx = W / 2, cy = H / 2;
    for (var i = 0; i < P.list.length; i++) {
      var p = P.list[i];
      var dirx = p.x - cx, diry = p.y - cy, dl = Math.sqrt(dirx * dirx + diry * diry) || 1;
      p.vx += ((dirx / dl) * 260 * (.3 + p.z) * g - p.vx) * Math.min(1, dt * 2);
      var vyExtra = (diry / dl) * 160 * g;
      p.ph += p.sw * dt; p.rot += p.spin * dt; p.flip += p.fs * dt;
      p.x += p.vx * dt;
      p.y += (p.vy * (1 + .6 * g) + vyExtra) * dt;
      var ox = -(state.spx - .5) * 60 * (.2 + p.z), oy = -(state.spy - .5) * 34 * (.2 + p.z);
      var X = p.x + Math.sin(p.ph) * p.amp + ox, Y = p.y + oy;
      if (Y > H + 80 || X < -120 || X > W + 120) { P.list[i] = newPetal(false); continue; }
      var fl = Math.abs(Math.cos(p.flip));
      var op = (.6 + p.z * .4) * (.55 + .45 * fl) * P.alpha;
      var spr = P.sprites[p.col][p.blur];
      var sc = p.size / 64;
      c.save();
      c.globalAlpha = op;
      c.translate(X, Y); c.rotate(p.rot); c.scale((.25 + .75 * fl) * sc, sc);
      c.drawImage(spr, -spr.width / 2, -spr.height / 2);
      c.restore();
    }
  }

  function initGrain() {
    var c = document.createElement('canvas'); c.width = c.height = 160;
    var x = c.getContext('2d'), d = x.createImageData(160, 160);
    for (var i = 0; i < d.data.length; i += 4) { var v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    x.putImageData(d, 0, 0);
    gate.querySelector('.sg-grain').style.backgroundImage = 'url(' + c.toDataURL() + ')';
  }

  /* ======================= loop ======================= */
  var last = performance.now();
  function frame(now) {
    if (!state.alive) return;
    var dt = Math.min(.05, (now - last) / 1000); last = now;
    state.t += dt;
    var k = Math.min(dt / 0.01667, 10);

    // intro grow-in
    if (state.started) state.intro = Math.min(1, state.intro + dt / (reduce ? .4 : 2.6));

    // hover / dispersal progress (ease in 2.5/s, out 3/s)
    var tgt = state.hover ? 1 : 0;
    state.hoverP += (tgt - state.hoverP) * Math.min(1, dt * (state.hover ? 2.5 : 3));

    // camera: idle drift + virtual scroll (soft 0.15 lerp)
    state.autoEase += (state.auto - state.autoEase) * Math.min(1, .25 * k * .25);
    state.drift += (reduce ? .25 : 1.15) * state.autoEase * dt;
    state.exitBoost *= Math.pow(.2, dt);
    state.drift += state.exitBoost * 22 * dt;
    var prevEase = state.scrollEase;
    state.scrollEase += (state.scroll - state.scrollEase) * Math.min(1, .15 * k * .5);
    state.vel = (state.scrollEase - prevEase) / Math.max(dt, .001);
    var target = -(state.drift + state.scrollEase * .012);
    state.camZ = target;
    var spd = clamp(Math.abs(state.vel) / 900 + state.exitBoost * .8, 0, 1);
    gate.style.setProperty('--spd', spd.toFixed(3));

    // mouse ease
    state.mOnEase += (state.mOn - state.mOnEase) * Math.min(1, dt * 4);
    state.ax += (state.mx * 2 - 1 - state.ax) * Math.min(1, dt * 6);
    state.ay += ((1 - state.my) * 2 - 1 - state.ay) * Math.min(1, dt * 6);

    if (G.gl) {
      var gl = G.gl, U = G.U;
      var fov = (G.aspect < .9 ? 62 : 48) * (1 + state.hoverP * .32);
      var introA = (1 - easeOut(state.intro)) * .55;
      var rx = -(Math.sin(state.t * .25) * .018) - introA + (state.ay * .03);
      var ry = state.ax * -.05;
      gl.uniformMatrix4fv(U.uProj, false, persp(fov, G.aspect, .1, 120));
      gl.uniformMatrix4fv(U.uView, false, viewMat(rx, ry, Math.sin(state.t * .4) * .08));
      gl.uniform1f(U.uTime, state.t);
      gl.uniform1f(U.uCamZ, state.camZ);
      gl.uniform1f(U.uDisp, state.hoverP);
      gl.uniform1f(U.uIntro, state.intro);
      gl.uniform1f(U.uPx, G.cv.height * .5);
      gl.uniform1f(U.uAspect, G.aspect);
      gl.uniform3f(U.uMouse, state.ax, state.ay, state.mOnEase * (1 - state.hoverP));
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.POINTS, 0, G.count);
      // cheap bloom: downsample + blur, screen-blended on top
      var b = G.bctx;
      G.fc = (G.fc || 0) + 1;
      if (b && G.fc % 2 === 0) {
        b.globalCompositeOperation = 'copy';
        if (G.canFilter) b.filter = 'blur(2px) brightness(1.25)';
        b.drawImage(G.cv, 0, 0, G.bloom.width, G.bloom.height);
        if (G.canFilter) b.filter = 'none';
      }
    }

    if (P.ctx) {
      if (gate.classList.contains('sg-on')) P.alpha += (1 - P.alpha) * Math.min(1, dt * 1.2);
      drawPetals(dt);
    }
    requestAnimationFrame(frame);
  }
  function easeOut(x) { return 1 - Math.pow(1 - x, 3); }

  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
})();
