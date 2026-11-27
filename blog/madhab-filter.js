/*
 * The madhab filter on the wudu and ghusl guides (written by tools/build-wudu-guide.py
 * and tools/build-ghusl-guide.py). Pick madhabs and kinds of ruling above the table, and
 * the table and every box of rulings on the page follow.
 *
 * - Boxes carry data-m (hanafi, maliki, shafii, hanbali) and data-k (req, sun, rec, no,
 *   or yes/cond for answers such as "does ghusl count as wudu?"). A note about
 *   particular madhabs carries data-ms="maliki shafii" and hides with them.
 * - An act stays if any picked madhab's ruling is a picked kind; the other picked
 *   madhabs' boxes on that row are faded, not hidden, so you can still compare.
 * - The pick goes in the URL (?madhab=hanafi,shafii&show=required) so a link keeps it,
 *   and the madhab is remembered in this browser for the other guide.
 * Without JS the panel stays hidden and the page shows everything.
 */
(function () {
  var page = document.querySelector('[data-mf]');
  var panel = document.getElementById('mf');
  if (!page || !panel) return;

  var MADHABS = ['hanafi', 'maliki', 'shafii', 'hanbali'];
  var KINDS = ['req', 'sun', 'rec', 'no'];
  var M_NAME = { hanafi: 'Hanafi', maliki: 'Maliki', shafii: 'Shafiʿi', hanbali: 'Hanbali' };
  var K_NAME = { req: 'Required', sun: 'Sunnah', rec: 'Recommended', no: 'Not done' };
  var K_URL = { req: 'required', sun: 'sunnah', rec: 'recommended', no: 'not-done' };
  var STORE = 'hayya-madhabs';

  // An empty set means all of them.
  var pickM = new Set();
  var pickK = new Set();

  function readStore() {
    try { return (localStorage.getItem(STORE) || '').split(','); } catch (e) { return []; }
  }
  function writeStore() {
    try {
      if (pickM.size) localStorage.setItem(STORE, ordered(MADHABS, pickM).join(','));
      else localStorage.removeItem(STORE);
    } catch (e) { /* private window: the pick just isn't remembered */ }
  }

  var query = new URLSearchParams(location.search);
  var urlM = query.get('madhab');
  (urlM != null ? urlM.split(',') : readStore()).forEach(function (m) {
    if (MADHABS.indexOf(m) >= 0) pickM.add(m);
  });
  var urlK = (query.get('show') || '').split(',');
  KINDS.forEach(function (k) { if (urlK.indexOf(K_URL[k]) >= 0) pickK.add(k); });
  if (pickM.size === MADHABS.length) pickM.clear();
  if (pickK.size === KINDS.length) pickK.clear();

  function ordered(all, set) { return all.filter(function (v) { return set.has(v); }); }
  function onM(m) { return !pickM.size || pickM.has(m); }
  function onK(k) { return !pickK.size || pickK.has(k); }
  function isAnswer(k) { return k === 'yes' || k === 'cond'; }

  // "Hanafi", "Hanafi and Shafiʿi", "Hanafi, Maliki and Hanbali"
  function list(words, joiner) {
    if (words.length < 2) return words[0] || '';
    return words.slice(0, -1).join(', ') + ' ' + joiner + ' ' + words[words.length - 1];
  }
  function madhabNames(joiner) { return list(ordered(MADHABS, pickM).map(function (m) { return M_NAME[m]; }), joiner); }
  function kindNames() { return list(ordered(KINDS, pickK).map(function (k) { return K_NAME[k]; }), 'or'); }
  function nothingHere(start) {
    var where = pickM.size ? 'in the ' + madhabNames('or') + ' madhab' : 'in any madhab';
    return start + ' marked ' + kindNames() + ' ' + where + '.';
  }

  // Shows or hides one row of boxes (a step's act, or a table row). Returns whether it stays.
  // keepAnswers: a yes/no answer row has no ruling to match, so it stays in the steps.
  function judge(cells, keepAnswers) {
    var shown = cells.filter(function (c) { return onM(c.dataset.m); });
    var answers = shown.every(function (c) { return isAnswer(c.dataset.k); });
    cells.forEach(function (c) {
      c.hidden = !onM(c.dataset.m);
      c.classList.toggle('is-dim', pickK.size > 0 && !answers && !onK(c.dataset.k));
    });
    if (!pickK.size) return true;
    if (answers) return keepAnswers;
    return shown.some(function (c) { return onK(c.dataset.k); });
  }

  var rows = Array.prototype.slice.call(page.querySelectorAll('.mrow'));
  var sets = Array.prototype.slice.call(page.querySelectorAll('.mset'));
  var table = page.querySelector('.mtable');
  var tableWrap = page.querySelector('.mtable-wrap');
  var empty = page.querySelector('.mf-empty');
  var status = panel.querySelector('.mf-status');
  var notes = Array.prototype.slice.call(page.querySelectorAll('.mf-note'));
  var buttons = Array.prototype.slice.call(panel.querySelectorAll('.mf-opt'));
  var cards = Array.prototype.slice.call(page.querySelectorAll('.minimum [data-m]'));
  var madhabNotes = Array.prototype.slice.call(page.querySelectorAll('[data-ms]'));
  var bodyRows = table ? Array.prototype.slice.call(table.tBodies[0].rows) : [];
  var actRows = bodyRows.filter(function (r) { return !r.classList.contains('group'); });

  function cellsOf(el, selector) { return Array.prototype.slice.call(el.querySelectorAll(selector)); }

  function render() {
    var n = pickM.size || MADHABS.length;
    page.dataset.n = n;

    buttons.forEach(function (b) {
      var set = b.dataset.group === 'm' ? pickM : pickK;
      b.setAttribute('aria-pressed', String(b.dataset.v ? set.has(b.dataset.v) : set.size === 0));
    });

    // The boxes in the steps and sections.
    rows.forEach(function (r) { r.hidden = !judge(cellsOf(r, '.mcell'), true); });
    sets.forEach(function (s) {
      var none = s.querySelector('.mf-none');
      var gone = cellsOf(s, '.mrow').every(function (r) { return r.hidden; });
      none.hidden = !gone;
      if (gone) none.textContent = nothingHere('Nothing here is');
    });
    cards.forEach(function (c) { c.hidden = !onM(c.dataset.m); });
    madhabNotes.forEach(function (p) { p.hidden = !p.dataset.ms.split(' ').some(onM); });

    // The table: columns, rows, then each group's title if anything under it is left.
    var shownActs = 0;
    if (table) {
      table.style.setProperty('--cols', n);
      cellsOf(table.tHead, '[data-m]').forEach(function (th) { th.hidden = !onM(th.dataset.m); });
      actRows.forEach(function (r) {
        r.hidden = !judge(cellsOf(r, 'td[data-m]'), false);
        if (!r.hidden) shownActs++;
      });
      var group = null, any = false;
      bodyRows.concat([null]).forEach(function (r) {
        if (!r || r.classList.contains('group')) {
          if (group) group.hidden = !any;
          group = r; any = false;
        } else if (!r.hidden) any = true;
      });
      tableWrap.hidden = shownActs === 0;
      empty.hidden = shownActs > 0;
      if (!shownActs) empty.textContent = nothingHere('No act is') + ' Pick another ruling or madhab above.';
    }

    var who = pickM.size ? madhabNames('and') : 'all four madhabs';
    status.textContent = (shownActs === actRows.length
      ? 'Showing all ' + actRows.length + ' acts, for '
      : 'Showing ' + shownActs + ' of ' + actRows.length + ' acts, for ') + who + '.';

    // The line above the steps.
    var filtered = pickM.size || pickK.size;
    var says = 'Below, you’re seeing ' +
      (pickM.size === 1 ? 'only the ' + madhabNames('and') + ' madhab' : pickM.size ? 'only ' + madhabNames('and') : 'all four madhabs') +
      (pickK.size ? ', and only acts marked ' + kindNames() : '') + '.';
    notes.forEach(function (p) {
      p.hidden = !filtered;
      p.firstElementChild.textContent = says;
    });
  }

  // Written by hand so the commas stay readable in a shared link (?madhab=hanafi,shafii).
  function writeUrl() {
    var q = new URLSearchParams(location.search);
    q.delete('madhab');
    q.delete('show');
    var parts = q.toString() ? [q.toString()] : [];
    if (pickM.size) parts.push('madhab=' + ordered(MADHABS, pickM).join(','));
    if (pickK.size) parts.push('show=' + ordered(KINDS, pickK).map(function (k) { return K_URL[k]; }).join(','));
    var s = parts.join('&');
    try { history.replaceState(history.state, '', location.pathname + (s ? '?' + s : '') + location.hash); } catch (e) { /* file:// */ }
  }

  panel.addEventListener('click', function (e) {
    var b = e.target.closest('.mf-opt');
    if (!b) return;
    var isM = b.dataset.group === 'm';
    var set = isM ? pickM : pickK;
    var v = b.dataset.v;
    if (!v) set.clear();                 // "All four" / "Every act"
    else if (set.has(v)) set.delete(v);  // unpicking the last one goes back to all
    else {
      set.add(v);
      if (set.size === (isM ? MADHABS : KINDS).length) set.clear();
    }
    render();
    writeUrl();
    if (isM) writeStore();
  });

  render();
})();
