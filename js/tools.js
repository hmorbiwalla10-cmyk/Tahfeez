/* The Excel and Word tools are big, so they are fetched only when they can be needed: on the pages that import,
   export or upload, never on the sign-in page and never just for opening the portal. */
(function () {
  'use strict';
  var app = document.getElementById('app'), asked = false, V = '?v=49';
  var PAGES = { students: 1, accounts: 1, notices: 1, reports: 1 };
  function load(src) { var s = document.createElement('script'); s.src = src + V; s.async = true; s.onerror = function () { asked = false; }; document.head.appendChild(s); }
  function get() { if (asked) return; asked = true; if (!window.XLSX) load('vendor/xlsx.core.min.js'); if (!window.mammoth) load('vendor/mammoth.browser.min.js'); }
  function look() { if (asked || !app || app.hidden) return; var t = document.querySelector('.tab[aria-selected=true]'); if (t && PAGES[t.dataset.tab]) get(); }
  document.addEventListener('pointerdown', function (e) { var t = e.target.closest && e.target.closest('.tab'); if (t && PAGES[t.dataset.tab]) get(); }, true);
  document.addEventListener('pointerover', function (e) { var b = !asked && e.target.closest && e.target.closest('button, label'); if (b && /excel|import/i.test(b.textContent)) get(); }, { passive: true });
  document.addEventListener('click', function () { setTimeout(look, 60); }, true);
  if (app) new MutationObserver(function () { setTimeout(look, 300); }).observe(app, { attributes: true, attributeFilter: ['hidden'] });
  window.addEventListener('hashchange', look); setTimeout(look, 1200);
})();
