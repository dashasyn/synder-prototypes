/* Synder UI kit — hover tooltip for any element with data-tip (status chips in tables, truncated names).
   Renders one white kit .tooltip on <body>, below-left of the element, so a scrolling .table-wrap can't clip it
   (production CommonTooltip is a portal too). Keyboard: shows on focus. Usage: <span class="status status-red" data-tip="…" tabindex="0">Failed</span> */
(function () {
  if (window.__synderTip) return; window.__synderTip = true;
  var tip, cur = null;
  function el() { if (!tip) { tip = document.createElement('div'); tip.className = 'tooltip tooltip--floating'; tip.setAttribute('role', 'tooltip'); tip.id = 'synder-tip'; document.body.appendChild(tip); } return tip; }
  function show(t) {
    var text = t.getAttribute('data-tip'); if (!text) return;
    var b = el(), r = t.getBoundingClientRect(); b.textContent = text; b.classList.add('is-open'); cur = t;
    t.setAttribute('aria-describedby', 'synder-tip');
    b.style.top = (r.bottom + window.scrollY + 14) + 'px';
    b.style.left = (Math.max(8, Math.min(r.left, document.documentElement.clientWidth - b.offsetWidth - 16)) + window.scrollX) + 'px';
  }
  function hide(t) { if (tip && (!t || cur === t)) { tip.classList.remove('is-open'); if (cur) cur.removeAttribute('aria-describedby'); cur = null; } }
  ['mouseover', 'focusin'].forEach(function (ev) { document.addEventListener(ev, function (e) { var t = e.target.closest && e.target.closest('[data-tip]'); if (t) show(t); }); });
  ['mouseout', 'focusout'].forEach(function (ev) { document.addEventListener(ev, function (e) { var t = e.target.closest && e.target.closest('[data-tip]'); if (t && !t.contains(e.relatedTarget)) hide(t); }); });
  window.addEventListener('scroll', function () { hide(); }, true);
})();
