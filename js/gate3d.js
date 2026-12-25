/* The start screen: Bab al-Futuh (Cairo) in real-time 3D, drawn by the small engine below (no library).
   The stone, sunlight and lantern light were calculated beforehand and saved in assets/gate, so a phone only has to draw them.
   Opening: daylight, then evening; the lanterns light, the bronze doors swing open. Choosing a portal walks through the gate.
   Without WebGL a still picture of the same gate is shown, and the two links always work. */
(function () {
  'use strict';
  var host = document.getElementById('gate3d'), body = document.body, V = '?v=49';
  if (!host) return;
  var reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var seen = false; try { seen = !!sessionStorage.getItem('qt_gate_seen'); } catch (e) {}
  var quick = reduce || seen || /[?&]nointro/.test(location.search);
  function ready() { body.classList.add('bf-ready'); }
  function settled() { ready(); body.classList.add('bf-settled'); try { sessionStorage.setItem('qt_gate_seen', '1'); } catch (e) {} }
  function still() { body.classList.add('bf-still'); settled(); }
  if (quick) ready(); else setTimeout(ready, 3000);            // the links never wait for the pictures
  var enter = null, links = document.querySelectorAll('.bf-door');
  Array.prototype.forEach.call(links, function (a) {
    a.addEventListener('click', function (e) {
      if (!enter || reduce || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
      e.preventDefault(); enter(function () { location.href = a.href; });
    });
  });
  function one(f) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = 'assets/gate/' + f + V; }); }
  // two sizes only; a browser too old for webp gets the still picture
  function pic(n, k) { return one(n + k + '.webp'); }
  // how strong is this device? 0 = old phone or data saver, 1 = normal, 2 = large sharp screen with memory to spare
  var nav = navigator, con = nav.connection || {}, cv = document.createElement('canvas'), gl = null, small = Math.min(screen.width, screen.height) < 700;
  var dpr = window.devicePixelRatio || 1, opt = { alpha: false, antialias: dpr < 2, depth: true, stencil: false, powerPreference: small ? 'low-power' : 'default' };
  try { gl = cv.getContext('webgl2', opt) || cv.getContext('webgl', opt) || cv.getContext('experimental-webgl', opt); } catch (e) {}
  if (!gl || typeof fetch !== 'function' || typeof TextDecoder !== 'function') { still(); return; }
  var two = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext, mts = gl.getParameter(gl.MAX_TEXTURE_SIZE), mem = nav.deviceMemory || 0, cores = nav.hardwareConcurrency || 4;
  var tier = con.saveData || /2g|3g/.test(con.effectiveType || '') || (mem && mem <= 2) || (mem && cores <= 2) || mts < 4096 || !two ? 0 : !small && (mem >= 8 || (!mem && cores >= 8)) ? 2 : 1;
  if (/[?&]tier=\d/.test(location.search)) tier = +/tier=(\d)/.exec(location.search)[1];
  var K = tier ? '-m' : '-s';
  Promise.all([fetch('assets/gate/gate.json' + V).then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); }), pic('hero-day', K), pic('hero-night', K), pic('env-day', K), pic('env-night', K), pic('ground-day', K), pic('ground-night', K)])
    .then(build).catch(still);

  var ease = function (x) { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * x * (x * (x * 6 - 15) + 10); };
  var span = function (t, a, b) { return ease((t - a) / (b - a)); };
  var mix = function (a, b, k) { return a + (b - a) * k; };

  /* ---- a very small drawing engine: the model is finished stone, so nothing has to be lit on the phone */
  function mul(a, b) { var o = new Float32Array(16); for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; }
  function nrm(x, y, z) { var l = Math.sqrt(x * x + y * y + z * z) || 1; return [x / l, y / l, z / l]; }
  function crs(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function build(R) {
    var buf = R[0], hl = new DataView(buf).getUint32(4, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, hl))), base = 8 + hl;
    host.appendChild(cv);
    var FADE = 'uniform float night,lamp,dusk;'
      + 'vec3 sky(float h){h=clamp(h,0.,1.);vec3 d=mix(vec3(.74,.83,.91),vec3(.25,.47,.74),pow(h,.62));vec3 g=mix(vec3(.96,.66,.42),vec3(.27,.30,.55),pow(min(1.,h*1.25),.55));vec3 n=mix(vec3(.105,.135,.31),vec3(.028,.043,.125),pow(h,.7));'
      + 'return mix(mix(d,g,dusk),n,night);}';
    function prog(v, f) {
      var p = gl.createProgram(); [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, 'precision mediump float;' + f]].forEach(function (x) { var s = gl.createShader(x[0]); gl.shaderSource(s, x[1]); gl.compileShader(s); gl.attachShader(p, s); });
      ['p', 'q', 'uv'].forEach(function (n, i) { gl.bindAttribLocation(p, i, n); }); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'shader');
      var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (var i = 0; i < n; i++) { var k = gl.getActiveUniform(p, i).name; u[k] = gl.getUniformLocation(p, k); } return { p: p, u: u };
    }
    // positions are stored as whole numbers; lo and size put them back in metres (x right, y up, z towards the viewer)
    var STONE = prog('attribute vec3 p;attribute vec2 uv;uniform mat4 m;uniform vec3 lo,sz;uniform vec4 rot;varying vec2 u;varying vec2 w;void main(){u=uv;vec3 a=lo+p*sz;vec3 b=vec3(a.x,a.z,-a.y);b.xz-=rot.xy;b=vec3(b.x*rot.w+b.z*rot.z,b.y,b.z*rot.w-b.x*rot.z);b.xz+=rot.xy;w=vec2(max(smoothstep(30.,55.,abs(b.x)),smoothstep(14.,34.,-b.z)*.35),0.);gl_Position=m*vec4(b,1.);}',
      'uniform sampler2D a,b;varying vec2 u;varying vec2 w;' + FADE + 'void main(){vec3 d=texture2D(a,u,-.6).rgb;d=mix(d,d*vec3(1.12,.80,.58),dusk);vec3 n=texture2D(b,u,-.6).rgb;vec3 c=d*(1.-night)+d*d*vec3(.10,.13,.26)*night*(1.-lamp)+n*lamp*max(night,.35);gl_FragColor=vec4(mix(c,sky(.05),w.x),1.);}');
    var GROUND = prog('attribute vec3 p;uniform mat4 m;varying vec2 u;varying float w,z;void main(){z=p.z;u=vec2((p.x+45.)/90.,(45.-p.z)/50.);w=max(smoothstep(30.,55.,abs(p.x)),smoothstep(12.,30.,-p.z));gl_Position=m*vec4(p,1.);}',
      'uniform sampler2D a,b;varying vec2 u;varying float w,z;' + FADE + 'void main(){vec2 t=1.-abs(1.-mod(u,2.));vec3 d=texture2D(a,t).rgb;d=mix(d,d*vec3(1.12,.80,.58),dusk);float k=lamp*(1.-smoothstep(9.,28.,z));vec3 n=texture2D(b,t).rgb;vec3 c=d*(1.-night)+d*d*vec3(.10,.13,.26)*night*(1.-k*.8)+n*k*max(night,.35);gl_FragColor=vec4(mix(c,sky(.05),clamp(w,0.,1.)),1.);}');
    var SKY = prog('attribute vec3 p;uniform vec3 f,r,t;varying vec3 d;void main(){d=f+r*p.x+t*p.y;gl_Position=vec4(p.xy,.9999,1.);}', 'varying vec3 d;' + FADE + 'void main(){gl_FragColor=vec4(sky(normalize(d).y*1.5),1.);}');
    var STAR = prog('attribute vec3 p;attribute vec2 q;uniform mat4 m;uniform vec3 c;uniform float t,r;varying float k;void main(){k=.55+.45*sin(t*1.3+p.x);gl_PointSize=q.x*r*1.5;gl_Position=m*vec4(p+c,1.);}', 'uniform float o;varying float k;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(1.,.95,.82)*smoothstep(.5,.1,d)*k*o,0.);}');
    var CARD = prog('attribute vec3 p;uniform mat4 m;uniform vec3 c,r,t;varying vec2 u;void main(){u=p.xy*.5+.5;gl_Position=m*vec4(c+r*p.x+t*p.y,1.);}', 'uniform sampler2D a;uniform float o,k;varying vec2 u;void main(){vec4 x=texture2D(a,u);gl_FragColor=vec4(x.rgb*o,x.a*o*k);}');
    var BIRD = prog('attribute vec3 p;uniform mat4 m;void main(){gl_Position=m*vec4(p,1.);}', 'uniform float o;void main(){gl_FragColor=vec4(vec3(.23,.25,.30)*o,o);}');
    var FLAG = prog('attribute vec3 p;uniform mat4 m;uniform vec3 c;uniform float t;varying vec2 u;varying float s;void main(){u=p.xy;float k=p.x*p.x*.5+p.x*.5,w=t*5.2-p.x*6.5+c.x;float z=sin(w)*.42*k;s=cos(w)*k;gl_Position=m*vec4(c+vec3(p.x*3.6-.25*k,(p.y-.5)*1.9-.35*k+sin(w*.7)*.12*k,z+.2),1.);}',
      'varying vec2 u;varying float s;' + FADE + 'void main(){vec2 q=(u-vec2(.42,.5))*vec2(1.9,1.);float a=atan(q.y,q.x),r=length(q);float st=smoothstep(.012,-.012,r-.27*(.72+.28*cos(8.*a)));float b=step(u.y,.10)+step(.90,u.y)+step(.95,u.x);vec3 c=mix(vec3(.07,.14,.44),vec3(.93,.72,.26),clamp(st+b,0.,1.));c*=.78+s*.34;c*=mix(vec3(1.),vec3(.62,.50,.46),night);gl_FragColor=vec4(c,1.);}');
    var SPARK = prog('attribute vec3 p;uniform mat4 m;uniform float t,r;varying float a;void main(){float h=fract(p.y+t*.07*(.6+p.z));vec3 q=vec3((p.x-.5)*(3.6+h*9.)+sin(t+p.x*30.)*.5,.4+h*8.5+sin(t*.8+p.z*20.)*.4,1.5+h*9.*p.z);a=sin(h*3.14)*(.6+.4*sin(t*4.+p.x*60.));gl_PointSize=(2.+4.5*p.z)*r;gl_Position=m*vec4(q,1.);}', 'uniform float o;varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(1.,.78,.38)*smoothstep(.5,.0,d)*a*o,0.);}');
    function vbo(d, dyn) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, dyn ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); return b; }
    var an = gl.getExtension('EXT_texture_filter_anisotropic'), af = an && tier ? Math.min(tier === 2 ? 8 : 4, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)) : 0;
    function tex(img, pre) {
      var x = gl.createTexture(), w = img.naturalWidth || img.width, pot = two || !(w & (w - 1)); gl.bindTexture(gl.TEXTURE_2D, x); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, pre ? 1 : 0);
      gl.texImage2D(gl.TEXTURE_2D, 0, pre ? gl.RGBA : gl.RGB, pre ? gl.RGBA : gl.RGB, gl.UNSIGNED_BYTE, img); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (pot) gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, pot ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (af && !pre) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, af); return x;
    }
    var maps = [[tex(R[1]), tex(R[2])], [tex(R[3]), tex(R[4])], [tex(R[5]), tex(R[6])]]; R = null;
    var parts = head.parts.map(function (p) {
      // the file holds differences between neighbours, which makes it about three times smaller to download
      var at = base + p.o, U8 = new Uint8Array(buf);
      function read(n, w, step) { var o = new Uint16Array(n * step), m = n * w; for (var c = 0; c < w; c++) for (var i = 0, v = 0; i < n; i++) { var z = U8[at + c * n + i] | (U8[at + m + c * n + i] << 8); v = (v + (z & 1 ? -((z + 1) >> 1) : z >> 1)) & 65535; o[i * step + c] = v; } at += m * 2; return o; }
      // a 4th number keeps every point on a 4-byte step, which older graphics chips need
      var P = read(p.v, 3, 4), T = read(p.v, 2, 2), X = read(p.i, 1, 1), ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, X, gl.STATIC_DRAW);
      return { h: p.n === 'doorL' ? -1 : p.n === 'doorR' ? 1 : 0, at: p.atlas, n: p.i, ib: ib, p: vbo(P), u: vbo(T), lo: p.lo, sz: p.size };
    }); buf = null;
    var quad = vbo(new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0])), gv = [], gx, gz;
    for (gz = -30; gz < 120; gz += 15) for (gx = -90; gx < 90; gx += 15) gv.push(gx, 0, gz, gx + 15, 0, gz, gx, 0, gz + 15, gx, 0, gz + 15, gx + 15, 0, gz, gx + 15, 0, gz + 15);
    var ground = vbo(new Float32Array(gv)), sp = [], sz = [], NS = tier ? 420 : 160;
    for (var s = 0; s < NS; s++) { var az = (Math.random() - 0.5) * 3, el = 0.06 + Math.random() * 0.95; sp.push(Math.sin(az) * Math.cos(el) * 380, Math.sin(el) * 380, -Math.cos(az) * Math.cos(el) * 380); sz.push(0.7 + Math.pow(Math.random(), 6) * 2.6, 0); }
    var starP = vbo(new Float32Array(sp)), starS = vbo(new Float32Array(sz));
    // soft light for the lanterns, the open doorway and the moon
    function cnv(w, h, f) { var c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); return tex(c, true); }
    var glowT = cnv(128, 128, function (g) { var r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,226,160,1)'); r.addColorStop(0.12, 'rgba(255,196,110,.62)'); r.addColorStop(0.4, 'rgba(255,160,70,.16)'); r.addColorStop(1, 'rgba(255,140,50,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
    var moonT = cnv(256, 256, function (g) {
      var r = g.createRadialGradient(128, 128, 20, 128, 128, 128); r.addColorStop(0, 'rgba(255,240,200,.30)'); r.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256);
      var c = document.createElement('canvas'); c.width = c.height = 256; var q = c.getContext('2d'); q.fillStyle = '#FFF3CF'; q.beginPath(); q.arc(128, 128, 46, 0, 7); q.fill(); q.globalCompositeOperation = 'destination-out'; q.beginPath(); q.arc(147, 114, 41, 0, 7); q.fill(); g.drawImage(c, 0, 0);
    });
    var hallT = cnv(128, 128, function (g) { var r = g.createRadialGradient(64, 86, 4, 64, 80, 78); r.addColorStop(0, '#FFF6DC'); r.addColorStop(0.35, '#FFD893'); r.addColorStop(0.75, '#E89B45'); r.addColorStop(1, '#8A4A16'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
    var poolT = cnv(128, 256, function (g) {
      for (var y = 0; y < 256; y++) { var k = y / 255, w = 26 + k * 36, a = Math.pow(1 - k, 1.7) * 0.85, l = g.createLinearGradient(64 - w, 0, 64 + w, 0); l.addColorStop(0, 'rgba(255,170,80,0)'); l.addColorStop(0.5, 'rgba(255,196,112,' + a + ')'); l.addColorStop(1, 'rgba(255,170,80,0)'); g.fillStyle = l; g.fillRect(0, y, 128, 1); }
    });
    var fv = [], NF = tier ? 12 : 6; for (s = 0; s < NF; s++) fv.push(s / NF, 0, 0, (s + 1) / NF, 0, 0, s / NF, 1, 0, s / NF, 1, 0, (s + 1) / NF, 0, 0, (s + 1) / NF, 1, 0);
    var flag = vbo(new Float32Array(fv)), pole = vbo(new Float32Array([-.018, -2.1, 0, .018, -2.1, 0, -.018, 1.15, 0, .018, 1.15, 0])), kv = [], NK = tier ? 60 : 22; for (s = 0; s < NK * 3; s++) kv.push(Math.random()); var spark = vbo(new Float32Array(kv));
    var rayT = cnv(256, 256, function (g) { g.translate(128, 246); for (var i = 0; i < 11; i++) { var a = -Math.PI / 2 + (i - 5) * 0.21 + Math.random() * 0.1, k = 0.025 + Math.random() * 0.045, l = 190 + Math.random() * 50, q = g.createRadialGradient(0, 0, 10, 0, 0, l); q.addColorStop(0, 'rgba(255,205,130,.42)'); q.addColorStop(1, 'rgba(255,180,90,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, l, a - k, a + k); g.closePath(); g.fill(); } });
    var N = tier ? 9 : 5, bp = new Float32Array(N * 18), bb = vbo(bp, true);
    function flock(t) {
      for (var i = 0; i < N; i++) {
        var a = t * 0.42 + i * 0.23 + 2.2, r = 21 + (i % 4) * 2.1, x = Math.cos(a) * r, z = Math.sin(a) * 12 - 6, y = 30 + Math.sin(a * 2 + i) * 1.6 + (i % 3) * 1.1, dx = -Math.sin(a), dz = Math.cos(a) * 0.6, f = Math.sin(t * 13 + i * 2.1) * 0.42, k = i * 18;
        [[dx * .34, 0, dz * .34], [-dx * .3, 0, -dz * .3], [-dz * 1.1 - dx * .2, f, dx * 1.1 - dz * .2], [dx * .34, 0, dz * .34], [-dx * .3, 0, -dz * .3], [dz * 1.1 - dx * .2, f, -dx * 1.1 - dz * .2]].forEach(function (p, j) { bp[k + j * 3] = x + p[0]; bp[k + j * 3 + 1] = y + p[1]; bp[k + j * 3 + 2] = z + p[2]; });
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, bb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, bp);
    }
    function attr(i, b, n, type, norm, stride) { gl.enableVertexAttribArray(i); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.vertexAttribPointer(i, n, type || gl.FLOAT, !!norm, stride || 0, 0); }
    function only(a) { for (var i = 0; i < 3; i++) if (a.indexOf(i) < 0) gl.disableVertexAttribArray(i); }
    function light(P, x) { gl.uniform1f(P.u.night, x.eve); gl.uniform1f(P.u.lamp, x.lamp); gl.uniform1f(P.u.dusk, x.dusk); }
    function pair(P, k) { gl.uniform1i(P.u.a, 0); gl.uniform1i(P.u.b, 1); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, maps[k][1]); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, maps[k][0]); }
    function card(t, c, r, u, o, k) { gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform3fv(CARD.u.c, c); gl.uniform3fv(CARD.u.r, r); gl.uniform3fv(CARD.u.t, u); gl.uniform1f(CARD.u.o, o); gl.uniform1f(CARD.u.k, k); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    function draw(E, L, ox, oy, x) {
      gl.viewport(0, 0, cv.width, cv.height); gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT);
      var f = nrm(L[0] - E[0], L[1] - E[1], L[2] - E[2]), r = crs(f, [0, 1, 0]); r = nrm(r[0], r[1], r[2]); var u = crs(r, f), th = Math.tan(F.fov * Math.PI / 360), as = W / H, n = 0.3, fr = 900;
      var view = new Float32Array([r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -(r[0] * E[0] + r[1] * E[1] + r[2] * E[2]), -(u[0] * E[0] + u[1] * E[1] + u[2] * E[2]), f[0] * E[0] + f[1] * E[1] + f[2] * E[2], 1]);
      var m = mul(new Float32Array([1 / (th * as), 0, 0, 0, 0, 1 / th, 0, 0, 2 * ox, -2 * oy, -(fr + n) / (fr - n), -1, 0, 0, -2 * fr * n / (fr - n), 0]), view);
      var sc = function (v, k) { return [v[0] * k, v[1] * k, v[2] * k]; };
      gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND);
      // the stone first and the sky last, so hidden sky is never painted
      gl.useProgram(STONE.p); gl.uniformMatrix4fv(STONE.u.m, false, m); light(STONE, x); only([0, 2]);
      parts.forEach(function (p) {
        pair(STONE, p.at); gl.uniform3fv(STONE.u.lo, p.lo); gl.uniform3fv(STONE.u.sz, p.sz); var a = p.h ? -p.h * x.open * 1.5 : 0; gl.uniform4f(STONE.u.rot, p.h * 2.47, p.h ? -2.6 : 0, Math.sin(a), Math.cos(a));
        attr(0, p.p, 3, gl.UNSIGNED_SHORT, true, 8); attr(2, p.u, 2, gl.UNSIGNED_SHORT, true); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, p.ib); gl.drawElements(gl.TRIANGLES, p.n, gl.UNSIGNED_SHORT, 0);
      });
      gl.useProgram(GROUND.p); gl.uniformMatrix4fv(GROUND.u.m, false, m); light(GROUND, x); pair(GROUND, 2); only([0]); attr(0, ground, 3); gl.drawArrays(gl.TRIANGLES, 0, gv.length / 3);
      gl.useProgram(CARD.p); gl.uniformMatrix4fv(CARD.u.m, false, m); gl.uniform1i(CARD.u.a, 0); attr(0, quad, 3); if (x.open > 0.001) card(hallT, [0, 3.2, -11], [4.5, 0, 0], [0, 4, 0], 0.94, 1);
      gl.useProgram(FLAG.p); gl.uniformMatrix4fv(FLAG.u.m, false, m); gl.uniform1f(FLAG.u.t, x.now % 1000); light(FLAG, x);
      attr(0, flag, 3); [-9.05, 9.05].forEach(function (fx) { gl.uniform3f(FLAG.u.c, fx, 31.2, 0); gl.drawArrays(gl.TRIANGLES, 0, NF * 6); });
      gl.useProgram(BIRD.p); gl.uniform1f(BIRD.u.o, 1); attr(0, pole, 3); [-9.05, 9.05].forEach(function (fx) { var k = new Float32Array(m); for (var i = 0; i < 4; i++) k[12 + i] = m[i] * fx + m[4 + i] * 31.1 + m[12 + i]; for (i = 0; i < 4; i++) k[i] = m[i] * 5; gl.uniformMatrix4fv(BIRD.u.m, false, k); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); });
      gl.depthFunc(gl.LEQUAL); gl.depthMask(false); gl.useProgram(SKY.p); attr(0, quad, 3); light(SKY, x);
      gl.uniform3f(SKY.u.f, f[0] + r[0] * 2 * ox * th * as - u[0] * 2 * oy * th, f[1] + r[1] * 2 * ox * th * as - u[1] * 2 * oy * th, f[2] + r[2] * 2 * ox * th * as - u[2] * 2 * oy * th); gl.uniform3fv(SKY.u.r, sc(r, th * as)); gl.uniform3fv(SKY.u.t, sc(u, th)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      if (x.eve > 0.02) {
        gl.useProgram(STAR.p); gl.uniformMatrix4fv(STAR.u.m, false, m); gl.uniform3fv(STAR.u.c, E); gl.uniform1f(STAR.u.t, x.now % 1000); gl.uniform1f(STAR.u.r, cv.width / W); gl.uniform1f(STAR.u.o, x.eve * x.eve); attr(0, starP, 3); attr(1, starS, 2); gl.drawArrays(gl.POINTS, 0, NS); gl.disableVertexAttribArray(1);
      }
      if (x.eve < 0.7) { flock(x.now); gl.useProgram(BIRD.p); gl.uniformMatrix4fv(BIRD.u.m, false, m); gl.uniform1f(BIRD.u.o, 1 - x.eve / 0.7); attr(0, bb, 3); gl.drawArrays(gl.TRIANGLES, 0, N * 6); }
      if (x.eve > 0.02 || x.lit > 0.01) {
        gl.useProgram(CARD.p); attr(0, quad, 3); var far = (F.d + 260) / F.d, mk = far * 0.94, ms = far * (F.wide ? 4.3 : 4.1);
        card(moonT, [E[0] * (1 - mk), E[1] + ((F.wide ? 27.5 : 29) - E[1]) * mk, -260], sc(r, ms), sc(u, ms), x.eve * x.eve, 1);
        card(poolT, [0, 0.03, 8.6], [4.5, 0, 0], [0, 0, -11], x.open * x.eve * 0.6, 0);
        head.lamps.forEach(function (l, i) { card(glowT, [l[0], l[2] + 0.05, -l[1] + 0.55], sc(r, 3), sc(u, 3), x.lit * (0.82 + Math.sin(x.now * 8 + i * 2.4) * 0.05), 0); });
        card(rayT, [Math.sin(x.now * 0.5) * 0.25, 6.6, 1.0], [6.4 + Math.sin(x.now * 0.8) * 0.5, 0, 0], [Math.sin(x.now * 0.33) * 0.5, 6.4, 0], x.open * x.eve * 0.55, 0);
        // a shooting star now and then
        var sh = (x.now % 9) / 0.9; if (sh < 1 && x.eve > 0.9) { var sx = E[0] - 150 + sh * 150, sy = E[1] + 150 - sh * 46; card(glowT, [sx, sy, -250], [20, -6.2, 0], [0.35, 1.1, 0], Math.sin(sh * 3.14) * 0.9, 0); }
        card(glowT, [0, 3.3, 1.2], sc(r, 8.5), sc(u, 7.5), x.open * x.eve * 0.42, 0);
        if (x.open > 0.05) { gl.useProgram(SPARK.p); gl.uniformMatrix4fv(SPARK.u.m, false, m); gl.uniform1f(SPARK.u.t, x.now % 1000); gl.uniform1f(SPARK.u.r, cv.width / W * H / 760); gl.uniform1f(SPARK.u.o, x.open * x.eve); attr(0, spark, 3); gl.drawArrays(gl.POINTS, 0, NK); }
      }
    }

    // ---- camera: the gate stands to the left on a wide screen, above the text on a phone
    var W = 1, H = 1, F = {}, best = Math.min(dpr, tier === 0 ? 1 : small ? 2 : 1.75), q = best;
    function size() {
      W = host.clientWidth || innerWidth; H = host.clientHeight || innerHeight;
      // never more than about 1.6 million dots (0.5 million on an old phone), whatever the screen claims
      var k = Math.min(q, Math.sqrt((tier === 0 ? 5e5 : tier === 1 ? 1.6e6 : 2.6e6) / (W * H))); cv.width = Math.max(1, Math.round(W * k)); cv.height = Math.max(1, Math.round(H * k));
      var wide = W / H > 1.02, fov = wide ? 36 : 44, tv = Math.tan(fov * Math.PI / 360), room = wide ? 0.56 : 1;
      var h1 = document.querySelector('.bf-copy h1'), top = h1 ? Math.max(0.3, Math.min(0.75, h1.offsetTop / H + (h1.offsetParent && h1.offsetParent !== host.parentNode ? h1.offsetParent.offsetTop / H : 0))) : 0.6;   // where the title starts on a phone
      var dW = (wide ? 17.5 : 15.6) / (tv * W / H * room), dH = wide ? 17.4 / tv : 14.5 / (tv * top * 0.84);
      F = { d: Math.max(dW, dH) + 4, fov: fov, ox: wide ? 0.215 : 0, oy: wide ? -0.03 : 0.5 - top * 0.54, wide: wide };
    }
    size(); window.addEventListener('resize', function () { size(); wake(); });
    var px = 0, py = 0, tx = 0, ty = 0, drag = null, yaw = 0, tyaw = 0;
    window.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse' || drag != null) wake(); if (e.pointerType === 'mouse') { tx = e.clientX / innerWidth - 0.5; ty = e.clientY / innerHeight - 0.5; } if (drag != null) tyaw = Math.max(-0.42, Math.min(0.42, (drag - e.clientX) / W * 1.1)); }, { passive: true });
    host.addEventListener('pointerdown', function (e) { drag = e.clientX; if (t0 && !done) skip(); });
    ['pointerup', 'pointercancel'].forEach(function (n) { window.addEventListener(n, function () { if (drag != null) { drag = null; tyaw = 0; wake(); } }); });

    var t0 = 0, off = 0, done = false, D = 5.2, go = 0, gone = null, day = 0, dayT = 0, last = 0, from = null;
    function skip() { if (!done) off += Math.max(0, D - 1.1 - (performance.now() / 1000 - t0 + off)); }
    var sk = document.querySelector('.bf-skip'); if (sk) sk.addEventListener('click', skip);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') skip(); });
    // the sun and moon button changes the time of day at the gate too
    document.addEventListener('click', function (e) {
      if (!e.target.closest || !e.target.closest('[data-theme-toggle]')) return;
      dayT = dayT ? 0 : 1; if (window.QTTheme) QTTheme.set(dayT ? 'dark' : 'light');      // core.js flips this next, so day at the gate = day colours in the portal
      if (reduce) day = dayT; if (!done) skip(); wake();
    }, true);
    enter = function (cb) { if (gone) return; gone = cb; go = performance.now() / 1000; wake(); body.classList.add('bf-entering'); setTimeout(function () { body.classList.add('fx-leaving'); }, 640); setTimeout(cb, 1180); };
    window.addEventListener('pageshow', function (e) { if (e.persisted) { gone = null; go = 0; body.classList.remove('fx-leaving', 'bf-entering'); wake(); } });

    /* Drawing stops completely when nothing moves, so the page then uses no battery. A touch, the mouse or a new size wakes it.
       If a device cannot keep up, the picture gets a little softer; if that is not enough, it goes straight to the last view. */
    var LIVE = [6, 20, 40][tier], on = false, busyTill = 0, slow = 0, n = 0, sum = 0;
    function wake() { busyTill = Math.max(busyTill, performance.now() / 1000 + (reduce ? 2.2 : 8)); if (!on) { on = true; last = performance.now() / 1000; n = sum = 0; requestAnimationFrame(frame); } }
    function clampTo(left) { return done ? Math.max(0, Math.min(1, 1 - left / 2)) : 0; }      // the sway fades out before the picture rests
    function measure(dt) {
      if (dt > 0.3) return; n++; sum += dt; if (n < 14) return; var avg = sum / n; n = sum = 0;
      if (avg > 0.028 && q > 0.75) { q = Math.max(0.75, Math.min(q, cv.width / W) * (avg > 0.045 ? 0.6 : 0.78)); size(); }
      else if (avg > 0.075 && ++slow > 1 && !done) off += D;
    }
    function frame(ms) {
      if (document.hidden) { on = false; return; }
      var now = ms / 1000; if (!t0) { t0 = now; if (quick) off = D; }
      var raw = now - last, dt = Math.max(0, Math.min(0.1, raw)); last = now; if (!window.__gateTest) measure(raw);
      var t = now - t0 + off, c = span(t, 0, 4.5), eve = span(t, 1.2, 3.3), lit = span(t, 1.7, 3.2), open = span(t, 3.0, 5.1);
      if (t > 2.8) ready(); if (t >= D && !done) { done = true; settled(); busyTill = Math.max(busyTill, now + (reduce ? 0.2 : LIVE)); }
      day += (dayT - day) * Math.min(1, dt * 2.2); if (Math.abs(dayT - day) < 0.004) day = dayT; eve *= 1 - day; lit *= 1 - day;
      px += (tx - px) * Math.min(1, dt * 4); py += (ty - py) * Math.min(1, dt * 4); yaw += (tyaw - yaw) * Math.min(1, dt * 5);
      // from close under the towers, up and back to the whole gate
      var an = mix(-0.62, 0.035 + (reduce ? 0 : Math.sin(now * 0.35) * 0.035 * (1 - clampTo(busyTill - now))) + px * 0.16 + yaw, c), d = mix(F.wide ? 25 : 31, F.d, c), P = [Math.sin(an) * d, mix(1.5, 4.6 - py * 2.2, c), Math.cos(an) * d], L = [mix(-2, 0, c), mix(15, F.wide ? 12.6 : 13.4, c), 0], ox = F.ox * c, oy = F.oy * c;
      if (gone) {
        var k = Math.min(1, (now - go) / 1.15), e = k * k * (3 - 2 * k), h = Math.pow(e, 1.6), g = Math.min(1, e * 1.6); P = [mix(P[0], 0, h), mix(P[1], 2.5, h), mix(P[2], -6.5, h)]; L = [mix(L[0], 0, g), mix(L[1], 2.9, g), mix(L[2], -20, g)];
        ox *= 1 - Math.min(1, e * 1.5); oy *= 1 - Math.min(1, e * 1.5); busyTill = now + 1;
      }
      draw(P, L, ox, oy, { now: now, eve: eve, lit: lit, open: open, dusk: Math.sin(Math.min(1, eve) * Math.PI) * 0.9 + eve * 0.1, lamp: lit * (1 + Math.sin(now * 7.3) * 0.012) });
      if (!body.classList.contains('bf-live')) body.classList.add('bf-live');
      window.__gateFrames = (window.__gateFrames || 0) + 1;
      if (!done || now < busyTill || day !== dayT) requestAnimationFrame(frame); else on = false;
    }
    document.addEventListener('visibilitychange', function () { if (!document.hidden) wake(); });
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); enter = null; still(); });
    window.__gate = { at: function (s, o) { off = s; t0 = performance.now() / 1000; done = false; if (o && o.day != null) day = dayT = o.day; wake(); }, info: function () { return { tier: tier, w: cv.width, h: cv.height, on: on, frames: window.__gateFrames }; } };
    wake();
  }
})();
