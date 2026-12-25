/* The Mishkat: a glass mosque lamp in real 3D that is lowered on its chains, is lit, and lights up the portal.
   Computers only: phones and tablets never build it. It is only decoration: it cannot be clicked, it reads no data,
   it stops drawing when it hangs still, and any click, key or scroll skips the opening. */
(function () {
  'use strict';
  var body = document.body, app = document.getElementById('app'); if (!app) return;
  var mm = function (q) { return !!(window.matchMedia && matchMedia(q).matches); };
  if (!mm('(hover: hover) and (pointer: fine)') || window.innerWidth < 1100 || window.innerHeight < 560) return;
  var student = app.classList.contains('sapp'), reduce = mm('(prefers-reduced-motion: reduce)'), KEY = 'qt_mishkat_' + (student ? 's' : 'i');
  var cv, gl, box, dark, S = null, on = false;

  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function ease(x) { x = clamp(x); return x * x * (3 - 2 * x); }
  function span(t, a, b) { return ease((t - a) / (b - a)); }
  function norm(v) { var l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }

  /* ---- shape: position, normal, picture place, kind (0 glass, 1 inside, 2 brass, 3 underside) */
  var P = [], N = [], U = [], I = [];
  function put(p, n, u, k) { P.push(p[0], p[1], p[2]); N.push(n[0], n[1], n[2]); U.push(u[0], u[1], k); return P.length / 3 - 1; }
  function curve(a, m) {      // smooth line through the points
    var o = [], g = function (i) { return a[Math.max(0, Math.min(a.length - 1, i))]; };
    for (var i = 0; i < a.length - 1; i++) for (var j = 0; j < m; j++) { var t = j / m, p = g(i - 1), q = g(i), r = g(i + 1), s = g(i + 2); o.push([0, 1].map(function (c) { return 0.5 * (2 * q[c] + (r[c] - p[c]) * t + (2 * p[c] - 5 * q[c] + 4 * r[c] - s[c]) * t * t + (3 * q[c] - p[c] - 3 * r[c] + s[c]) * t * t * t); })); }
    o.push(a[a.length - 1]); return o;
  }
  function lathe(pts, kind, flip) {
    var A = 96, b = P.length / 3, m = pts.length;
    for (var i = 0; i <= A; i++) for (var j = 0; j < m; j++) {
      var a = i / A * Math.PI * 2, p = pts[Math.max(0, j - 1)], q = pts[Math.min(m - 1, j + 1)], n = norm([q[1] - p[1], -(q[0] - p[0]), 0]); if (flip) n = [-n[0], -n[1], 0];
      put([pts[j][0] * Math.sin(a), pts[j][1], pts[j][0] * Math.cos(a)], [n[0] * Math.sin(a), n[1], n[0] * Math.cos(a)], kind === 3 ? [0.5 + pts[j][0] * Math.sin(a) / 2, 0.5 + pts[j][0] * Math.cos(a) / 2] : [i / A, (pts[j][1] - 0.92) / 1.353], kind);
    }
    for (i = 0; i < A; i++) for (j = 0; j < m - 1; j++) { var c = b + i * m + j, d = c + m; I.push(c, d, d + 1, c, d + 1, c + 1); }
  }
  function link(c, dir, side, R, r, L) {     // one long chain link
    var a = norm(dir), s = norm(side), w = cross(a, s), b = P.length / 3, A = 16, B = 7;
    for (var i = 0; i < A; i++) for (var j = 0; j < B; j++) {
      var t = i / A * Math.PI * 2, e = j / B * Math.PI * 2, o = [Math.cos(t), Math.sin(t)], n = [0, 1, 2].map(function (k) { return (s[k] * o[0] + a[k] * o[1]) * Math.cos(e) + w[k] * Math.sin(e); });
      put([0, 1, 2].map(function (k) { return c[k] + s[k] * o[0] * R + a[k] * (o[1] * R + (o[1] > 0 ? L : -L) * Math.min(1, Math.abs(o[1]) * 3)) + n[k] * r; }), n, [0, 0], 2);
    }
    for (i = 0; i < A; i++) for (j = 0; j < B; j++) { var q = b + i * B + j, u = b + ((i + 1) % A) * B + j, q2 = b + i * B + (j + 1) % B, u2 = b + ((i + 1) % A) * B + (j + 1) % B; I.push(q, u, u2, q, u2, q2); }
  }
  function tube(p, r, side) {      // a bent iron rod
    var b = P.length / 3, B = 8, i, j, s = norm(side); for (i = 0; i < p.length; i++) { var u = p[Math.max(0, i - 1)], v = p[Math.min(p.length - 1, i + 1)], f = norm([v[0] - u[0], v[1] - u[1], v[2] - u[2]]), w = cross(f, s); for (j = 0; j < B; j++) { var e = j / B * 6.2832, n = [0, 1, 2].map(function (k) { return s[k] * Math.cos(e) + w[k] * Math.sin(e); }); put([0, 1, 2].map(function (k) { return p[i][k] + n[k] * r; }), n, [0, 0], 4); } }
    for (i = 0; i < p.length - 1; i++) for (j = 0; j < B; j++) { var q = b + i * B + j, q2 = b + i * B + (j + 1) % B; I.push(q, q + B, q2 + B, q, q2 + B, q2); }
  }
  function chain(pts, k) {      // links laid along a line of points
    var d = [0], i, j; for (i = 1; i < pts.length; i++) d.push(d[i - 1] + Math.sqrt([0, 1, 2].reduce(function (t, c) { return t + Math.pow(pts[i][c] - pts[i - 1][c], 2); }, 0)));
    var l = d[d.length - 1], n = Math.max(2, Math.round(l / (0.25 * k)));
    function at(x) { x = Math.max(0, Math.min(l, x)); for (j = 1; j < d.length - 1 && d[j] < x; j++); var t = (x - d[j - 1]) / (d[j] - d[j - 1] || 1); return [0, 1, 2].map(function (c) { return pts[j - 1][c] + (pts[j][c] - pts[j - 1][c]) * t; }); }
    for (i = 0; i < n; i++) { var x = (i + 0.5) * l / n, p = at(x - 0.1 * k), q = at(x + 0.1 * k), f = norm([q[0] - p[0], q[1] - p[1], q[2] - p[2]]), out = Math.abs(f[1]) > 0.97 ? [0.3, 0, 1] : [0, 1, 0], s1 = norm(cross(f, out)), s2 = cross(f, s1), m = i % 2 ? 0.92 : 0.38; link(at(x), f, [0, 1, 2].map(function (c) { return s1[c] * Math.cos(m * 1.7) + s2[c] * Math.sin(m * 1.7); }), 0.072 * k, 0.023 * k, 0.075 * k); }
  }
  var RING = 6.3, TOP = 15;
  function shape() {
    // foot, collar, low wide belly, neck, open mouth with a rolled lip
    lathe(curve([[0.90, 0.0], [0.97, 0.03], [0.985, 0.10], [0.93, 0.22], [0.80, 0.42], [0.70, 0.57], [0.67, 0.64], [0.74, 0.69], [1.06, 0.74], [1.40, 0.88], [1.66, 1.10], [1.80, 1.38], [1.84, 1.65], [1.81, 1.90], [1.73, 2.12], [1.665, 2.27], [1.655, 2.37], [1.73, 2.50], [1.85, 2.64], [1.93, 2.79], [1.935, 2.90], [1.89, 2.97]], 5), 0);
    lathe(curve([[1.89, 2.97], [1.84, 2.96], [1.79, 2.86], [1.68, 2.66], [1.59, 2.49], [1.57, 2.34], [1.66, 2.1], [1.72, 1.75], [1.5, 1.2], [0.9, 0.86], [0, 0.80]], 4), 1);
    lathe([[0.90, 0], [0.87, 0.0], [0.84, 0.04], [0.4, 0.07], [0, 0.07]], 3);
    lathe([[1.655, 2.245], [1.70, 2.255], [1.715, 2.31], [1.70, 2.365], [1.66, 2.375]], 4);      // dark iron band round the neck
    for (var i = 0; i < 3; i++) {
      var a = i * Math.PI * 2 / 3 + 0.12, x = Math.sin(a), z = Math.cos(a), pts = [], j, t;
      // a scroll of wrought iron: small curl below, over the lip, larger curl above that takes the chain
      for (j = 0; j <= 12; j++) { t = j / 12; pts.push([1.97 + Math.cos(0.4 - t * 5.0) * (0.04 + 0.075 * t), 2.10 + Math.sin(0.4 - t * 5.0) * (0.04 + 0.075 * t)]); }
      pts = pts.concat(curve([[1.87, 2.17], [1.90, 2.30], [2.02, 2.44], [2.09, 2.60], [2.07, 2.78]], 5));
      for (j = 0; j <= 14; j++) { t = j / 14; pts.push([2.18 - Math.cos(t * 5.2) * (0.125 - 0.075 * t), 2.86 + Math.sin(t * 5.2) * (0.125 - 0.075 * t)]); }
      tube(pts.map(function (q) { return [x * q[0], q[1], z * q[0]]; }), 0.030, [z, 0, -x]);
      tube([[x * 1.68, 2.31, z * 1.68], [x * 1.93, 2.32, z * 1.93]], 0.030, [z, 0, -x]);
      chain([[x * 2.16, 3.0, z * 2.16], [x * 0.22, RING - 0.1, z * 0.22]], 1.12);
    }
    lathe([[0.02, RING + 0.42], [0.1, RING + 0.36], [0.13, RING + 0.24], [0.3, RING + 0.1], [0.32, RING], [0.26, RING - 0.1], [0.05, RING - 0.14]].reverse(), 2);
    chain([[0, RING + 0.4, 0], [0, TOP, 0]], 1.45);
  }

  /* the writing on the lamp, drawn letter by letter as on the lamps of the masjid: foliated Kufi without dots */
  function enamel() {
    var W = 4096, H = 1024, c = document.createElement('canvas'), g = c.getContext('2d'), BR = '#3A2018', GR = '#22301F', RED = '#6E3A32', SX = 0.588, SY = 1.258; c.width = W; c.height = H; g.lineJoin = 'round'; g.lineCap = 'butt';
    function ink(d, w, col, fill) { var p = new Path2D(d); if (fill) { g.fillStyle = col; g.fill(p); } if (w) { g.strokeStyle = col; g.lineWidth = w; g.stroke(p); } }
    function at(x, y, f, k) { g.save(); g.translate(x, y); if (k) g.scale(k, 1); f(); g.restore(); }
    // letters: x runs right to left, the line they stand on is y = 560
    function waw() { ink('M28 -112C-6 -98 -42 -66 -40 -28C-38 6 2 10 26 -8M28 -116L30 -4C28 34 0 52 -62 36', 30, BR); }
    function ra() { ink('M10 -104C20 -52 18 0 -2 30C-22 50 -48 48 -78 42M-22 -72L8 -84', 30, BR); }
    function alif(h) { ink('M0 0L0 ' + (-h) + 'M-2 ' + (-h + 12) + 'L-26 ' + (-h - 14) + 'M2 ' + (-h + 12) + 'L22 ' + (-h - 10), 30, BR); }
    function heh() { ink('M22 -96C-22 -84 -36 -40 -26 6C-14 46 34 48 40 8C44 -30 34 -62 6 -84L-24 -128L-60 -112L-46 -86', 30, BR); }
    function leaf() {      // the vine leaf over the first word, with its curl
      ink('M126 -64C108 -96 62 -98 30 -74C4 -46 -36 -34 -74 -28C-102 -22 -104 6 -92 18C-74 6 -56 12 -60 32C-64 50 -50 62 -20 50C32 22 58 -18 70 -44C90 -58 114 -50 126 -64Z', 3, GR, 1);
      ink('M26 -72C-34 -88 -86 -72 -112 -36C-134 6 -126 38 -88 58C-60 66 -40 62 -32 54', 17, BR); ink('M-112 -34C-146 -12 -186 -12 -204 -30C-216 -54 -198 -72 -166 -76', 22, BR); ink('M-140 2C-166 36 -192 58 -238 64', 14, BR);
    }
    function trefoil() { ink('M-150 -4L-94 -20L-30 -18L42 -26', 30, BR); [[-140, -32, 17], [-36, -44, 18], [30, -47, 18], [-156, -2, 15], [-98, 12, 15]].forEach(function (q) { g.beginPath(); g.arc(q[0], q[1], q[2], 0, 7); g.fillStyle = BR; g.fill(); }); ink('M-46 -18C-14 12 -8 42 -14 80M-38 100C-32 78 10 74 42 80L108 82M36 78L48 46', 22, BR); }
    function grapes() {
      ink('M-96 78C-128 54 -148 30 -140 -6C-128 -36 -82 -42 -42 -36', 17, BR); ink('M-88 90C-36 98 10 74 50 54M16 -36C74 -30 76 46 70 74C62 96 48 104 32 98', 17, BR);
      var P = [[-34, -18], [-10, -26], [14, -22], [36, -8], [-26, 4], [-2, -2], [20, 4], [42, 16], [-12, 24], [12, 26], [32, 34], [4, 44]]; P.forEach(function (q) { g.beginPath(); g.arc(q[0], q[1], 12.5, 0, 7); g.fillStyle = RED; g.fill(); g.lineWidth = 3; g.strokeStyle = BR; g.stroke(); });
    }
    function curl() { ink('M100 -10C56 -18 46 -44 26 -60C6 -80 -50 -84 -96 -78', 20, BR); ink('M-90 -72C-58 -54 -44 -36 -30 -26L48 -24M-30 -26C-70 -12 -94 10 -108 42M50 -42C62 -8 56 20 46 44', 17, BR); }
    function verse() {
      // نور
      at(1738, 560, function () { ink('M-34 -228C8 -210 26 -184 26 -160L26 -20L-46 -18M0 -148L26 -160', 30, BR); }); at(1688, 545, waw);
      // على
      at(1590, 560, ra); ink('M1534 478C1504 452 1450 456 1444 495C1442 524 1472 541 1538 538L1524 562L1347 562', 30, BR); at(1396, 562, function () { ink('M0 0L-4 -246M-4 -232L-26 -258M-4 -232L16 -256', 25, BR); }); ink('M1366 562L1304 481L1258 530C1282 547 1298 570 1288 600L1196 601', 30, BR);
      // نور
      ink('M1196 396L1203 574L1137 565M1176 426L1198 404', 30, BR); at(1137, 575, waw); at(1028, 570, ra);
      // يهدى
      ink('M934 422C948 460 953 512 953 565L855 565M914 565L776 411L730 432L750 460', 30, BR); ink('M792 464C750 478 740 524 750 560C760 600 810 610 818 570C824 530 816 494 790 488', 26, BR); ink('M592 408L600 482L676 482C684 510 690 540 708 560L592 560', 30, BR);
      ink('M548 474L484 428C462 456 498 478 520 526C540 584 492 600 452 570C400 530 392 470 406 420C420 380 436 330 402 296', 26, BR);
      // الله
      at(352, 560, function () { alif(268); }); at(262, 560, function () { alif(262); }); at(190, 560, function () { alif(262); }); ink('M272 562L112 562M164 556L160 462C118 474 92 522 106 550', 26, BR);
      // لنوره
      at(20, 560, function () { alif(266); }); ink('M-60 440L-54 562M30 562L-128 562', 30, BR); at(-132, 556, waw); at(-226, 562, ra); at(-340, 552, heh);
      // من يشاء
      ink('M-450 562L-610 562M-470 562C-430 548 -440 486 -476 494C-516 506 -500 556 -470 562M-600 440L-602 552C-606 606 -660 612 -694 566', 30, BR);
      ink('M-746 448L-742 562L-960 562M-800 440L-798 562M-846 440L-844 562M-892 440L-890 562', 30, BR); at(-958, 562, function () { alif(266); }); ink('M-1016 486C-1050 478 -1052 516 -1020 516M-1010 540L-1056 548', 20, BR);
      // vines growing from the letters
      at(1642, 345, leaf); at(1290, 356, trefoil); at(1032, 350, grapes); at(766, 372, curl); ink('M660 366C676 332 668 300 640 298M642 304C560 288 526 330 546 372C570 412 640 410 676 388', 20, BR); ink('M610 398L602 372', 20, BR); ink('M322 282L498 286C520 326 500 358 466 370', 20, BR);
      at(-50, 352, function () { g.scale(0.8, 0.9); curl(); }); at(-190, 352, leaf); at(-470, 356, grapes); at(-700, 360, trefoil);
    }
    function strip(x0, x1, y) {      // the narrow border: flowers and paired curls, dark green
      var n = Math.round((x1 - x0) / 150), st = (x1 - x0) / n, i, k; ink('M' + x0 + ' ' + (y - 42) + 'L' + x1 + ' ' + (y - 42) + 'M' + x0 + ' ' + (y + 42) + 'L' + x1 + ' ' + (y + 42), 6, GR);
      for (i = 0; i < n; i++) at(x0 + (i + 0.5) * st, y, function () {
        g.fillStyle = GR; for (k = 0; k < 4; k++) { g.save(); g.rotate(k * Math.PI / 2 + 0.785); g.beginPath(); g.ellipse(15, 0, 14, 10, 0, 0, 7); g.fill(); g.restore(); }
        [1, -1].forEach(function (s) { g.save(); g.scale(s, 1); ink('M30 34C22 8 24 -26 48 -30C72 -30 72 4 52 6C42 6 40 -8 50 -12', 8, GR); ink('M75 -36L75 36M52 24C60 32 70 30 74 18', 8, GR); g.restore(); });
      });
    }
    function medal() {
      ink('M-62 -262C-150 -232 -246 -130 -246 0C-246 130 -150 232 -62 262C-50 246 -30 250 -22 262C-10 246 10 246 22 262C30 250 50 246 62 262C150 232 246 130 246 0C246 -130 150 -232 62 -262C50 -246 30 -250 22 -262C10 -246 -10 -246 -22 -262C-30 -250 -50 -246 -62 -262Z', 16, BR);
      [1, -1].forEach(function (s) { g.save(); g.scale(1, s); ink('M0 -384C34 -350 26 -322 0 -306C-26 -322 -34 -350 0 -384ZM-6 -300C-30 -334 -70 -330 -84 -304C-58 -300 -40 -290 -20 -276ZM6 -300C30 -334 70 -330 84 -304C58 -300 40 -290 20 -276Z', 4, BR, 1); ink('M-20 -266L0 -300L20 -266', 10, BR); g.restore(); });
      ink('M-154 -95 -147 -115H-123V-95ZM-138 -95V-127H-133V-95ZM-148 -151V-168L-133 -176V-160Q-134 -157 -136 -155Q-139 -153 -142 -152Q-145 -151 -148 -151ZM-148 -172V-218L-133 -222V-180ZM-133 -121 -152 -147Q-151 -147 -148 -147Q-145 -147 -142 -148Q-139 -149 -137 -150Q-134 -152 -133 -155ZM-152 -95Q-158 -95 -162 -99Q-167 -102 -169 -108Q-172 -114 -172 -121Q-172 -128 -169 -134Q-167 -140 -162 -143Q-158 -147 -152 -147Q-147 -147 -143 -143Q-138 -140 -136 -134Q-133 -128 -133 -121Q-133 -114 -136 -108Q-138 -102 -143 -99Q-147 -95 -152 -95ZM-152 -115Q-150 -115 -149 -117Q-148 -119 -148 -121Q-148 -123 -149 -125Q-150 -127 -152 -127Q-154 -127 -156 -125Q-157 -123 -157 -121Q-157 -119 -156 -117Q-154 -115 -152 -115ZM-113 -95V-115H-87V-95ZM-128 -95V-115H-117V-218L-101 -222V-99Q-101 -97 -103 -96Q-104 -95 -105 -95Q-106 -95 -106 -95ZM-92 -95V-115H-81V-218L-66 -222V-99Q-66 -97 -67 -96Q-68 -95 -69 -95Q-70 -95 -70 -95ZM-33 -104Q-34 -101 -37 -98Q-40 -96 -44 -95Q-47 -94 -51 -95Q-55 -96 -57 -100Q-60 -103 -60 -110V-218L-44 -222V-110Q-44 -106 -43 -105Q-42 -103 -40 -103Q-38 -102 -36 -103Q-34 -104 -33 -104ZM-15 -95 -3 -122Q-1 -118 1 -117Q3 -115 6 -115H26L33 -95ZM3 -95V-115H27L35 -95ZM35 -95 43 -115H67V-95ZM35 -95Q30 -95 25 -99Q21 -102 18 -108Q15 -114 15 -121Q15 -130 19 -137Q23 -143 29 -146Q31 -146 33 -148Q34 -150 35 -156Q36 -150 38 -148Q39 -147 41 -146Q47 -143 51 -136Q54 -130 54 -121Q54 -114 52 -108Q49 -102 45 -99Q40 -95 35 -95ZM35 -115Q37 -115 38 -117Q39 -119 39 -121Q39 -123 38 -125Q37 -127 35 -127Q33 -127 32 -125Q31 -123 31 -121Q31 -119 32 -117Q33 -115 35 -115ZM62 -95V-115H73V-142L88 -147V-115H97V-150L112 -155V-115H121V-158L136 -163V-115H150V-95ZM158 -62Q155 -62 153 -65Q151 -67 151 -71Q151 -75 153 -78Q155 -80 158 -80Q161 -80 163 -78Q165 -75 165 -71Q165 -67 163 -65Q161 -62 158 -62ZM146 -95V-115H157V-142L172 -147V-99Q172 -97 171 -96Q170 -95 168 -95Q167 -95 167 -95ZM-178 15Q-182 15 -185 13Q-188 11 -188 7Q-188 4 -185 2Q-182 -1 -178 -1Q-173 -1 -170 2Q-167 4 -167 7Q-167 11 -170 13Q-173 15 -178 15ZM-154 63V45H-128V63ZM-179 91Q-187 91 -193 89Q-200 87 -204 83Q-209 79 -212 74Q-214 69 -214 63Q-214 57 -211 51Q-207 46 -202 41Q-197 37 -192 34Q-191 37 -192 39Q-193 42 -195 44Q-193 45 -192 47Q-191 48 -190 50Q-190 52 -190 54Q-192 53 -194 52Q-196 52 -198 52Q-202 52 -205 55Q-207 59 -207 63Q-207 69 -204 73Q-201 77 -196 79Q-191 81 -184 81Q-177 81 -172 79Q-167 76 -164 72Q-161 67 -161 61Q-161 58 -163 55Q-164 52 -166 49Q-168 46 -170 44L-159 27Q-152 33 -147 41Q-141 50 -141 62Q-141 71 -146 78Q-152 84 -160 88Q-169 91 -179 91ZM-135 63V45H-100L-88 63ZM-88 63 -76 45H-41V63ZM-88 63Q-96 63 -103 60Q-109 57 -113 52Q-117 47 -117 40Q-117 33 -111 27Q-105 21 -96 19Q-94 18 -92 16Q-90 15 -88 10Q-86 15 -84 16Q-82 18 -79 19Q-71 21 -65 27Q-59 33 -59 40Q-59 47 -63 52Q-67 57 -74 60Q-80 63 -88 63ZM-88 45Q-85 45 -83 44Q-82 42 -82 40Q-82 38 -83 37Q-85 35 -88 35Q-91 35 -93 37Q-95 38 -95 40Q-95 42 -93 44Q-91 45 -88 45ZM-48 63V45H-19Q-22 44 -25 41Q-28 38 -30 35L-19 18Q-12 26 -5 32Q3 38 11 42Q19 45 26 45H73L62 63ZM108 63V45H134V63ZM62 84Q70 85 76 85Q82 85 85 83Q88 81 89 78Q90 75 90 72V21L113 18V71Q113 79 109 83Q105 88 98 90Q92 92 85 92Q78 92 72 90Q65 88 62 84ZM127 63V45H143V-44L166 -48V60Q166 61 164 62Q162 63 160 63Q159 63 159 63ZM214 55Q213 58 209 60Q204 62 198 63Q193 64 187 63Q182 62 178 59Q175 56 175 50V-44L197 -48V50Q197 53 199 54Q201 56 204 56Q207 56 210 56Q212 55 214 55ZM-172 198 -158 176Q-156 179 -153 180Q-151 181 -148 181H-124L-115 198ZM-151 198V181H-122L-113 198ZM-113 198 -104 181H-75V198ZM-113 198Q-119 198 -125 195Q-130 192 -133 187Q-136 182 -136 177Q-136 169 -132 163Q-127 158 -120 156Q-117 155 -116 154Q-114 152 -113 147Q-111 152 -110 154Q-108 155 -106 156Q-99 158 -94 164Q-90 169 -90 177Q-90 182 -93 187Q-96 192 -101 195Q-107 198 -113 198ZM-113 181Q-111 181 -109 180Q-108 178 -108 177Q-108 174 -109 173Q-111 172 -113 172Q-115 172 -117 173Q-118 174 -118 177Q-118 178 -117 180Q-115 181 -113 181ZM-54 226Q-57 226 -60 223Q-62 221 -62 218Q-62 215 -60 213Q-57 210 -54 210Q-51 210 -48 213Q-46 215 -46 218Q-46 221 -48 223Q-51 226 -54 226ZM-79 226Q-82 226 -84 223Q-87 221 -87 218Q-87 215 -84 213Q-82 210 -79 210Q-75 210 -73 213Q-70 215 -70 218Q-70 221 -73 223Q-75 226 -79 226ZM-64 198V181H-33V198ZM-81 198V181H-68V158L-50 155V195Q-50 197 -51 197Q-52 198 -54 198Q-55 198 -55 198ZM-38 198V181H-15Q-17 180 -19 177Q-22 174 -24 171L-15 155Q-10 162 -3 168Q3 174 9 178Q16 181 21 181H59L50 198ZM87 198V181H108V198ZM50 218Q57 220 61 219Q66 219 68 217Q71 215 72 213Q73 210 73 206V158L91 155V206Q91 213 87 218Q84 222 79 224Q74 226 68 226Q63 226 58 224Q53 222 50 218ZM102 198V181H115V96L133 92V195Q133 197 132 197Q130 198 129 198Q128 198 128 198ZM172 190Q171 193 168 195Q164 198 160 198Q155 199 151 198Q146 197 143 194Q140 191 140 186V96L158 92V186Q158 189 160 190Q162 191 164 192Q166 192 168 191Q171 191 172 190Z', 2.5, BR, 1);
    }
    g.scale(SX, SY); var half = W / 2 / SX, i, x;
    for (i = 0; i < 3; i++) { x = i * half; at(x, 434, function () { g.scale(0.97, 0.93); medal(); }); }
    for (i = 0; i < 2; i++) at(i * half, 0, function () {
      var a = 300, b = half - 300; ink('M' + a + ' 84L' + b + ' 84M' + a + ' 232L' + b + ' 232M' + a + ' 640L' + b + ' 640M' + a + ' 792L' + b + ' 792', 11, RED); strip(a, b, 158); strip(a, b, 716);
      at(b - 1772 * 1.0, 0, verse);
    });
    return c;
  }
  function soft(w, f) { var c = document.createElement('canvas'); c.width = c.height = w; f(c.getContext('2d'), w); return c; }

  var VS = 'attribute vec3 p,n,u;uniform mat4 m;uniform vec4 s;uniform float y0;varying vec3 vn,vp,vu,lp;void main(){vec3 a=vec3(p.x*s.w+p.z*s.z,p.y,p.z*s.w-p.x*s.z),b=vec3(n.x*s.w+n.z*s.z,n.y,n.z*s.w-n.x*s.z);lp=p;a.y-=15.;a=vec3(a.x*s.y-a.y*s.x,a.x*s.x+a.y*s.y,a.z);a.y+=15.+y0;vn=vec3(b.x*s.y-b.y*s.x,b.x*s.x+b.y*s.y,b.z);vp=a;vu=u;gl_Position=m*vec4(a,1.);}';
  var FS = 'precision highp float;uniform sampler2D t;uniform vec3 e;uniform float lit,fl;varying vec3 vn,vp,vu,lp;void main(){vec3 N=normalize(vn),V=normalize(e-vp);if(dot(N,V)<0.)N=-N;float nv=max(dot(N,V),0.);vec3 K=normalize(vec3(-.55,.6,.75)),Q=normalize(vec3(.8,.1,.55));'
    + 'float df=max(dot(N,K),0.),sp=pow(max(dot(N,normalize(K+V)),0.),70.)+.5*pow(max(dot(N,normalize(Q+V)),0.),40.),rim=pow(1.-nv,3.);vec3 c;float d=distance(lp,vec3(0.,1.85,0.)),g=lit*fl;'
    + 'if(vu.z>3.5){vec3 b=vec3(.17,.115,.09);c=b*(.35+.6*df)+vec3(.8,.7,.6)*sp*.35+vec3(.55,.27,.10)*g*max(dot(N,normalize(vec3(0.,2.7,0.)-lp)),0.)*.7+b*g*.35;}else if(vu.z>1.5&&vu.z<2.5){vec3 b=vec3(.52,.40,.28);float w=.5+.5*N.y;c=b*(.16+.35*df+.30*w*w)+b*1.3*sp+vec3(1.,.62,.26)*g*max(dot(N,normalize(vec3(0.,2.6,0.)-lp)),0.)*1.1/(1.+.10*d*d)+b*g*.12;}'
    + 'else if(vu.z>2.5){vec2 q=vu.xy*2.-1.;float r=length(q)/.9,a=mod(atan(q.x,-q.y),1.25664)-.62832,k=r*cos(a)*.92+r*abs(sin(a))*2.6,st=smoothstep(.84,.75,k)*(1.-.7*smoothstep(.62,.53,k)),rg=smoothstep(.90,.94,r);vec3 gl=vec3(.90,.72,.47);c=mix(gl*(.26+.25*df)+vec3(1.,.78,.44)*g*(.85-.25*r),vec3(.42,.24,.08)*(.35+.75*g),st*.8);c=mix(c,vec3(.30,.20,.09)*(.5+.8*g),rg*.75);}'
    + 'else if(vu.z>.5){c=vec3(.50,.36,.20)*(.32+.4*df)+vec3(1.,.80,.48)*g*(1.15-.16*d);}'
    + 'else{vec3 gb=vec3(.90,.81,.67);float b=.5+.5*sin(lp.y*23.+sin(vu.x*31.)*1.6+sin(vu.x*83.)*.5);float w=.66*exp(-d*d*.30)+.36;vec3 gc=mix(vec3(1.,.69,.38),vec3(1.,.90,.69),clamp(w*1.25-.2,0.,1.));float und=smoothstep(.0,-.9,N.y);c=gb*(.12+.46*df*(1.-.5*g)+.035*b)*(1.-.35*und*(1.-g))+gc*w*(1.+.05*b)*mix(.5,1.08,nv)*g;vec4 x=texture2D(t,vu.xy)*step(.006,vu.y)*step(vu.y,.994);c=mix(c,x.rgb/max(x.a,.01)*(.36+.6*df+.30*g*w),x.a*.98);c+=vec3(1.,.94,.82)*sp*(.42-.16*g)+mix(vec3(.42,.36,.30),vec3(1.,.62,.26),g)*rim*.34;}'
    + 'gl_FragColor=vec4(min(c,vec3(1.)),1.);}';
  var VQ = 'attribute vec3 p;uniform mat4 m;uniform vec4 c,s;varying vec2 u;void main(){u=p.xy*.5+.5;vec2 q=vec2(p.x*s.x-p.y*s.y,p.x*s.y+p.y*s.x)*c.w;gl_Position=m*vec4(c.xyz+vec3(q,0.),1.);}', FQ = 'precision mediump float;uniform sampler2D t;uniform float o;varying vec2 u;void main(){gl_FragColor=vec4(texture2D(t,u).rgb*o,0.);}';
  var VM = 'attribute vec3 p;uniform mat4 m;uniform float t,z,k;varying float a;void main(){float h=fract(p.y+t*.035*(.5+p.z));vec3 q=vec3(sin(p.x*40.+t*.3)*(1.+h*2.2),3.-h*5.4,cos(p.x*23.+t*.2)*1.6);a=sin(h*3.14)*k;gl_PointSize=z*(1.5+3.*p.z);gl_Position=m*vec4(q,1.);}', FM = 'precision mediump float;varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(1.,.80,.42)*smoothstep(.5,.0,d)*a,0.);}';

  function build() {
    cv = document.createElement('canvas'); try { var o = { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'default' }; gl = cv.getContext('webgl', o) || cv.getContext('experimental-webgl', o); } catch (e) {}
    if (!gl) return false;
    function prog(v, f, at) { var p = gl.createProgram(), u = {}; [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(function (x) { var s = gl.createShader(x[0]); gl.shaderSource(s, x[1]); gl.compileShader(s); gl.attachShader(p, s); }); at.forEach(function (n, i) { gl.bindAttribLocation(p, i, n); }); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'shader'); for (var i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { var k = gl.getActiveUniform(p, i).name; u[k] = gl.getUniformLocation(p, k); } return { p: p, u: u }; }
    function buf(d, t) { var b = gl.createBuffer(); t = t || gl.ARRAY_BUFFER; gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); return b; }
    function tex(c) { var x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); var a = gl.getExtension('EXT_texture_filter_anisotropic'); if (a) gl.texParameterf(gl.TEXTURE_2D, a.TEXTURE_MAX_ANISOTROPY_EXT, 4); return x; }
    shape(); var mo = []; for (var i = 0; i < 70; i++) mo.push(Math.random(), Math.random(), Math.random());
    S = { a: prog(VS, FS, ['p', 'n', 'u']), q: prog(VQ, FQ, ['p']), d: prog(VM, FM, ['p']), P: buf(new Float32Array(P)), N: buf(new Float32Array(N)), U: buf(new Float32Array(U)), I: buf(new Uint16Array(I), gl.ELEMENT_ARRAY_BUFFER), n: I.length, Q: buf(new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0])), M: buf(new Float32Array(mo)), t: tex(enamel()),
      g: tex(soft(256, function (g, w) { var r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,214,140,.95)'); r.addColorStop(0.22, 'rgba(255,184,96,.42)'); r.addColorStop(0.55, 'rgba(255,150,60,.10)'); r.addColorStop(1, 'rgba(255,140,50,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); })),
      r: tex(soft(512, function (g, w) { g.translate(w / 2, w / 2); for (var i = 0; i < 22; i++) { var a = i / 22 * 6.283 + Math.random() * 0.2, k = 0.02 + Math.random() * 0.055, l = w * (0.34 + Math.random() * 0.15), r = g.createRadialGradient(0, 0, 20, 0, 0, l); r.addColorStop(0, 'rgba(255,205,130,.30)'); r.addColorStop(1, 'rgba(255,190,110,0)'); g.fillStyle = r; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, l, a - k, a + k); g.closePath(); g.fill(); } })) };
    P = N = U = I = null;
    box = document.createElement('div'); box.className = 'mk'; box.setAttribute('aria-hidden', 'true'); box.appendChild(cv);
    dark = document.createElement('div'); dark.className = 'mk-dark'; dark.setAttribute('aria-hidden', 'true'); dark.innerHTML = '<i></i>';
    body.appendChild(dark); body.appendChild(box);
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); end(); });
    return true;
  }
  function end() { on = false; if (box) box.style.display = 'none'; if (dark) dark.style.display = 'none'; body.classList.remove('mk-lit', 'mk-play'); body.classList.add('mk-off'); }

  /* ---- playing it */
  var t0 = 0, last = 0, W = 760, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 1.5), sw = 0, sv = 0, tw = -0.7, mx = 0, seen = false, dockX = null, wakeTill = 0, skipAt = 0, n = 0, sum = 0;
  var T = { drop: 1.9, light: 2.0, spread: 3.7, move: 5.4, done: 7.2 };
  function dock() {      // is there an empty margin wide enough to keep the lamp hanging?
    if (student) return window.innerWidth >= 1180 ? window.innerWidth - 165 : null;
    var pg = document.getElementById('page'), r = pg ? pg.getBoundingClientRect().right : window.innerWidth, gap = window.innerWidth - r; return gap >= 250 ? r + gap / 2 : null;
  }
  function size() { H = window.innerHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px'; dockX = dock(); }
  function draw(x) {
    var u = 8.6, D = 17, E = [0, -3.6, D], L = [0, 0.95, 0], f = norm([L[0] - E[0], L[1] - E[1], L[2] - E[2]]), r = norm(cross(f, [0, 1, 0])), up = cross(r, f), th = u / 2 / D, as = W / H, a = 1, b = 60;
    var v = [r[0], up[0], -f[0], 0, r[1], up[1], -f[1], 0, r[2], up[2], -f[2], 0, -(r[0] * E[0] + r[1] * E[1] + r[2] * E[2]), -(up[0] * E[0] + up[1] * E[1] + up[2] * E[2]), f[0] * E[0] + f[1] * E[1] + f[2] * E[2], 1], p = [1 / (th * as), 0, 0, 0, 0, 1 / th, 0, 0, 0, 0, -(b + a) / (b - a), -1, 0, 0, -2 * b * a / (b - a), 0], m = new Float32Array(16);
    for (var c = 0; c < 4; c++) for (var q = 0; q < 4; q++) m[c * 4 + q] = p[q] * v[c * 4] + p[4 + q] * v[c * 4 + 1] + p[8 + q] * v[c * 4 + 2] + p[12 + q] * v[c * 4 + 3];
    gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
    function at(i, bf) { gl.enableVertexAttribArray(i); gl.bindBuffer(gl.ARRAY_BUFFER, bf); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 0, 0); }
    var cx = Math.sin(x.sw) * 13.3, cy = 15 - Math.cos(x.sw) * 13.3 + x.y;
    var card = function (t, y, s, a, o) { gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform4f(S.q.u.c, cx, y, 0, s); gl.uniform4f(S.q.u.s, Math.cos(a), Math.sin(a), 0, 0); gl.uniform1f(S.q.u.o, o * x.lit * x.fl); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
    if (x.lit > 0.01) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.disable(gl.DEPTH_TEST);
      gl.useProgram(S.q.p); gl.uniformMatrix4fv(S.q.u.m, false, m); at(0, S.Q);
      card(S.r, cy, 4.1, x.now * 0.05, 0.75 * x.ray); card(S.r, cy, 3.7, -x.now * 0.035, 0.6 * x.ray); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); }
    gl.useProgram(S.a.p); gl.uniformMatrix4fv(S.a.u.m, false, m); gl.uniform4f(S.a.u.s, Math.sin(x.sw), Math.cos(x.sw), Math.sin(x.tw), Math.cos(x.tw)); gl.uniform1f(S.a.u.y0, x.y); gl.uniform3fv(S.a.u.e, E); gl.uniform1f(S.a.u.lit, x.lit); gl.uniform1f(S.a.u.fl, x.fl); gl.bindTexture(gl.TEXTURE_2D, S.t);
    at(0, S.P); at(1, S.N); at(2, S.U); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, S.I); gl.drawElements(gl.TRIANGLES, S.n, gl.UNSIGNED_SHORT, 0); gl.disableVertexAttribArray(1); gl.disableVertexAttribArray(2);
    if (x.lit > 0.01) {
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.disable(gl.DEPTH_TEST); gl.depthMask(false);
      gl.useProgram(S.q.p); gl.uniformMatrix4fv(S.q.u.m, false, m); at(0, S.Q);
      card(S.g, cy, 4.1, 0, 0.42); card(S.g, cy + 1.15, 1.6, 0, 0.30); 
      gl.useProgram(S.d.p); gl.uniformMatrix4fv(S.d.u.m, false, m); gl.uniform1f(S.d.u.t, x.now); gl.uniform1f(S.d.u.z, cv.height / 768); gl.uniform1f(S.d.u.k, x.lit * 0.8); at(0, S.M); gl.drawArrays(gl.POINTS, 0, 70);
    }
  }
  function frame(ms) {
    if (!on || !S) return; if (document.hidden) { on = false; return; }
    var now = ms / 1000; if (!t0) t0 = now; var raw = now - last, dt = Math.max(0, Math.min(0.05, raw)); last = now;
    if (raw < 0.5 && !window.__mkTest) { n++; sum += raw; if (n === 16) { if (sum / n > 0.034 && dpr > 0.75) { dpr = Math.max(0.75, dpr * 0.72); size(); } else if (sum / n > 0.09 && now - t0 < T.move) t0 -= 1; n = sum = 0; } }
    var t = now - t0; if (seen) t += T.done;
    // lowered on the chain, with a soft stop, then a pendulum that calms down
    var k = clamp(t / T.drop), y = seen && reduce ? 0 : 9.5 * Math.pow(1 - ease(k), 1.6) - (k >= 1 ? 0.10 * Math.exp(-(t - T.drop) * 2.4) * Math.sin((t - T.drop) * 9) : 0);
    sv += (-2.6 * sw - 0.55 * sv) * dt; sw += sv * dt; tw += ((mx * 0.35 + 0.42 + Math.sin(now * 0.25) * 0.10) - tw) * dt * 0.9;
    var lit = clamp((t - T.light) / 0.9), fl = lit < 1 ? 0.75 + 0.25 * Math.sin(t * 34) * Math.sin(t * 13) : 1 + Math.sin(now * 7.1) * 0.018 + Math.sin(now * 12.7) * 0.012; lit = ease(lit);
    var mv = span(t, T.move, T.done), stay = dockX != null, sc = 1, x = window.innerWidth / 2;
    if (stay) { x += (dockX - x) * mv; sc = 1 - (student ? 0.22 : 0.32) * mv; } else if (mv > 0) y += 9.5 * Math.pow(mv, 1.7);
    box.style.transform = 'translate3d(' + (x - W / 2).toFixed(1) + 'px,0,0) scale(' + sc.toFixed(4) + ')';
    // the light spreads from the lamp and uncovers the page
    var sp = span(t, T.light + 0.1, T.spread); if (sp < 1) { dark.style.opacity = String(Math.min(1, t / 0.35) * (1 - Math.pow(sp, 3))); dark.style.backgroundColor = 'rgba(4,7,26,' + (1 - span(t, T.light, T.light + 0.6)).toFixed(3) + ')'; dark.firstChild.style.transform = 'scale(' + (0.5 + sp * sp * 2.6).toFixed(3) + ')'; } else if (dark.style.display !== 'none') { dark.style.display = 'none'; body.classList.remove('mk-play'); }
    if (t > T.light + 0.4) body.classList.add('mk-lit');
    draw({ sw: sw, tw: tw, y: y, lit: lit, fl: fl, now: now, ray: 1 - 0.45 * mv });
    if (!stay && mv >= 1) { try { sessionStorage.setItem(KEY, '1'); } catch (e) {} box.style.display = 'none'; on = false; return; }
    if (t > T.done) { try { sessionStorage.setItem(KEY, '1'); } catch (e) {} if (now > wakeTill + 6 || (now > wakeTill && Math.abs(sv) < 0.0012 && Math.abs(sw) < 0.002)) { on = false; return; } }
    requestAnimationFrame(frame);
  }
  function wake(s) { if (!S || box.style.display === 'none' || app.hidden) return; wakeTill = performance.now() / 1000 + (s || 12); if (!on) { on = true; last = performance.now() / 1000; requestAnimationFrame(frame); } }
  function skip() { if (!t0 || seen) return; var t = performance.now() / 1000 - t0; if (t < T.spread) t0 -= T.spread - t; }
  function play() {
    try { seen = !!sessionStorage.getItem(KEY); } catch (e) {} if (reduce) seen = true;
    if (seen && dock() == null) return;
    if (!S) { try { if (!build()) return; } catch (e) { end(); return; } }
    box.style.display = ''; dark.style.display = seen ? 'none' : ''; if (!seen) body.classList.add('mk-play'); size(); t0 = 0; sw = seen ? 0.012 : 0.075; sv = 0; tw = seen ? 0 : -1.1; on = false; wake(16);
  }
  function start() {
    if (!app.hidden) play();
  }
  body.classList.add('mk-pc'); if (student) body.classList.add('mk-side');
  var was = app.hidden; new MutationObserver(function () { if (app.hidden === was) return; was = app.hidden; if (!was) start(); else if (box) { on = false; box.style.display = 'none'; dark.style.display = 'none'; body.classList.remove('mk-play'); try { sessionStorage.removeItem(KEY); } catch (e) {} } }).observe(app, { attributes: true, attributeFilter: ['hidden'] });
  if (!was) start();
  window.addEventListener('resize', function () { if (S) { size(); wake(2); } });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) wake(6); });
  window.addEventListener('pointermove', function (e) { mx = e.clientX / window.innerWidth * 2 - 1; if (dockX != null && Math.abs(e.clientX - dockX) < 260) wake(8); }, { passive: true });
  window.addEventListener('scroll', function () { if (dockX != null && S) { sv += (Math.random() - 0.5) * 0.012; wake(5); } }, { passive: true });
  ['pointerdown', 'keydown', 'wheel'].forEach(function (k) { window.addEventListener(k, skip, { passive: true }); });
  window.__mk = { at: function (s) { seen = false; size(); box.style.display = ''; dark.style.display = ''; t0 = performance.now() / 1000 - s; wake(30); }, on: function () { return on; } };
})();
