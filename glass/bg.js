/* Strike Editor — interactive background: a glowing blue "planet arc" with a silky fibre
   texture, a second ribbon sweeping the top, film grain. Follows the cursor and the scroll. */
(function () {
  'use strict';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cv = document.createElement('canvas');
  cv.className = 'gx-bg';
  cv.setAttribute('aria-hidden', 'true');
  var gl = null;
  try { gl = cv.getContext('webgl', { antialias: false, alpha: false, depth: false, powerPreference: 'low-power' }); } catch (e) {}

  function mount() { document.body.insertBefore(cv, document.body.firstChild); }
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
  if (!gl) { document.documentElement.classList.add('gx-nogl'); return; }

  var VS = 'attribute vec2 p; void main(){ gl_Position = vec4(p,0.0,1.0); }';
  var FS = [
    '#ifdef GL_FRAGMENT_PRECISION_HIGH',
    'precision highp float;',
    '#else',
    'precision mediump float;',
    '#endif',
    'uniform vec2 uRes; uniform float uTime, uScroll, uLight; uniform vec2 uMouse; uniform float uMouseOn;',
    'float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }',
    'float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);',
    '  return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }',
    'float fbm(vec2 p){ float s=0.0, a=0.5; for(int i=0;i<4;i++){ s+=a*n(p); p=p*2.03+vec2(1.7,9.2); a*=0.5; } return s; }',
    'void main(){',
    '  vec2 uv = gl_FragCoord.xy/uRes;',
    '  float asp = uRes.x/uRes.y;',
    '  vec2 p = (uv-0.5)*vec2(asp,1.0);',
    '  vec2 m = (uMouse-0.5)*vec2(asp,1.0);',
    '  float t = uTime*0.06;',
    '  float sc = uScroll;',
    '  vec2 w = vec2(fbm(p*1.3+vec2(t,-t)), fbm(p*1.3+vec2(-t,t)+4.0)) - 0.5;',
    '  vec2 q = p + w*0.22;',
    // planet arc (bottom-right), drifting with scroll and pulled toward the cursor
    '  vec2 c1 = vec2(0.42*asp + sin(sc*1.7)*0.16, -1.12 + cos(sc*1.3)*0.1) + (m)*0.07*uMouseOn;',
    '  float r1 = 1.18 + sin(t*3.0)*0.02;',
    '  vec2 d1v = q - c1; float d1 = length(d1v) - r1; float a1 = atan(d1v.y, d1v.x);',
    '  float fib1 = 0.82 + 0.18*sin(a1*260.0 + fbm(q*5.0+t)*22.0 + d1*40.0);',
    '  float rim1 = exp(-abs(d1)*9.0);',
    '  float core1 = exp(-abs(d1)*38.0);',
    '  float body1 = d1 < 0.0 ? exp(d1*3.2)*fib1 : 0.0;',
    '  float halo1 = d1 > 0.0 ? exp(-d1*3.2)*0.55 : 0.0;',
    // second ribbon sweeping across the top
    '  vec2 c2 = vec2(-0.15*asp - cos(sc*1.1)*0.2, 1.55 + sin(sc*0.9)*0.1);',
    '  float r2 = 1.05 + sin(t*2.0+1.0)*0.03;',
    '  vec2 d2v = q - c2; float d2 = length(d2v) - r2; float a2 = atan(d2v.y, d2v.x);',
    '  float band2 = exp(-abs(d2+0.05)*14.0) * (0.8+0.2*sin(a2*220.0 + fbm(q*5.0-t)*20.0));',
    '  float edge2 = exp(-abs(d2)*55.0);',
    // cursor light
    '  float ml = exp(-dot(p-m,p-m)*7.0)*uMouseOn;',
    '  float I = body1*0.55 + rim1*0.5 + halo1*0.28 + band2*0.42 + ml*0.12;',
    '  float W = core1*0.75 + edge2*0.4;',
    '  vec3 deep = vec3(0.01,0.03,0.12), blue = vec3(0.05,0.28,0.95), cyan = vec3(0.35,0.82,1.0), white = vec3(0.86,0.97,1.0);',
    '  vec3 col = mix(vec3(0.0), deep, smoothstep(0.0,0.25,I));',
    '  col = mix(col, blue, smoothstep(0.15,0.75,I));',
    '  col = mix(col, cyan, smoothstep(0.55,1.15,I+W*0.5));',
    '  col += white*W*0.55;',
    '  col += vec3(0.1,0.25,0.8)*ml*0.18;',
    '  float vig = smoothstep(1.35, 0.2, length(p*vec2(0.8,1.0)));',
    '  col *= mix(0.55, 1.0, vig);',
    '  float g = h(gl_FragCoord.xy + fract(uTime)*91.0) - 0.5;',
    '  col += g*0.045;',
    // light theme: pale ground, the arc reads as blue ink
    '  vec3 lcol = mix(vec3(0.94,0.95,0.98), vec3(0.62,0.74,1.0), smoothstep(0.05,0.6,I));',
    '  lcol = mix(lcol, vec3(0.16,0.38,1.0), smoothstep(0.45,1.1,I+W*0.4));',
    '  lcol += g*0.03;',
    '  gl_FragColor = vec4(mix(col, lcol, uLight), 1.0);',
    '}'
  ].join('\n');

  function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(o)); return null; } return o; }
  var pr = gl.createProgram(), v = sh(gl.VERTEX_SHADER, VS), f = sh(gl.FRAGMENT_SHADER, FS);
  if (!v || !f) { document.documentElement.classList.add('gx-nogl'); return; }
  gl.attachShader(pr, v); gl.attachShader(pr, f); gl.linkProgram(pr); gl.useProgram(pr);
  var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  var loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  var U = {}; ['uRes', 'uTime', 'uScroll', 'uLight', 'uMouse', 'uMouseOn'].forEach(function (k) { U[k] = gl.getUniformLocation(pr, k); });

  var S = { mx: .5, my: .5, tx: .5, ty: .5, on: 0, ton: 0, sc: 0, light: 0, tl: 0, t: Math.random() * 100 };
  function resize() {
    var scale = Math.min(window.devicePixelRatio || 1, 1.5) * (innerWidth > 1600 ? .5 : .6);
    cv.width = Math.max(2, Math.round(innerWidth * scale)); cv.height = Math.max(2, Math.round(innerHeight * scale));
    gl.viewport(0, 0, cv.width, cv.height);
    gl.uniform2f(U.uRes, cv.width, cv.height);
    if (reduce) draw();
  }
  addEventListener('resize', resize);
  addEventListener('pointermove', function (e) { S.tx = e.clientX / innerWidth; S.ty = 1 - e.clientY / innerHeight; if (e.pointerType !== 'touch') S.ton = 1; }, { passive: true });
  document.addEventListener('pointerleave', function () { S.ton = 0; });
  if (reduce) addEventListener('scroll', function () { requestAnimationFrame(draw); }, { passive: true });

  function theme() { return document.documentElement.getAttribute('data-theme') === 'light' ? 1 : 0; }
  function draw() {
    var max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    var target = scrollY / max * 3.2;
    S.sc += (target - S.sc) * (reduce ? 1 : .06);
    S.tl = theme(); S.light += (S.tl - S.light) * (reduce ? 1 : .08);
    gl.uniform1f(U.uTime, S.t); gl.uniform1f(U.uScroll, S.sc); gl.uniform1f(U.uLight, S.light);
    gl.uniform2f(U.uMouse, S.mx, S.my); gl.uniform1f(U.uMouseOn, S.on);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  var last = performance.now();
  function loop(now) {
    var dt = Math.min(.05, (now - last) / 1000); last = now;
    if (!document.hidden) {
      S.t += dt;
      S.mx += (S.tx - S.mx) * Math.min(1, dt * 2.5); S.my += (S.ty - S.my) * Math.min(1, dt * 2.5);
      S.on += (S.ton - S.on) * Math.min(1, dt * 2);
      draw();
    }
    requestAnimationFrame(loop);
  }
  resize();
  if (reduce) draw(); else requestAnimationFrame(loop);
})();
