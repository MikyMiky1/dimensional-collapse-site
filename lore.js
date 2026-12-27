/* The Lore — navigation and search.
   The book itself is already in the HTML; this only decides which page is open. */

(function () {
  'use strict';

  var pages   = Array.prototype.slice.call(document.querySelectorAll('.page'));
  var cover   = document.getElementById('cover');
  var rail    = document.querySelector('.contents');
  var toggle  = document.querySelector('.contents-toggle');
  var docNav  = Array.prototype.slice.call(document.querySelectorAll('.documents a'));
  var railDocs = Array.prototype.slice.call(document.querySelectorAll('.contents-doc'));
  var dialog  = document.getElementById('search');
  var input   = document.getElementById('q');
  var results = document.getElementById('results');

  /* ------------------------------------------------------------ routing */

  function route() {
    var hash = location.hash.replace(/^#\/?/, '');
    var bits = hash.split('/');
    if (bits[0] === 'cover' || hash === '') return showCover();
    return showPage(bits[0], bits[1]);
  }

  function showCover() {
    pages.forEach(function (p) { p.classList.remove('is-open'); });
    cover.classList.add('is-open');
    document.body.classList.remove('is-reading');
    document.body.classList.add('is-cover');
    markDoc(null);
    document.title = 'The Lore · Dimensional Collapse';
  }

  function showPage(doc, pageNumber) {
    var page = document.getElementById(doc + '-' + pageNumber);
    if (!page) return showCover();

    pages.forEach(function (p) { p.classList.remove('is-open'); });
    cover.classList.remove('is-open');
    page.classList.add('is-open');
    document.body.classList.add('is-reading');
    document.body.classList.remove('is-cover');

    markDoc(doc);
    markRail(page);
    document.title = page.querySelector('h2').textContent + ' · The Lore';

    if (window.innerWidth <= 900) rail.classList.remove('is-open');
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  }

  function markDoc(doc) {
    docNav.forEach(function (a) {
      var target = a.getAttribute('href').split('/')[1];
      if (doc && target === doc) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
    railDocs.forEach(function (section) {
      section.classList.toggle('is-open', section.dataset.doc === doc);
    });
  }

  function markRail(page) {
    Array.prototype.forEach.call(rail.querySelectorAll('a'), function (a) {
      if (a.getAttribute('href') === '#/' + page.dataset.doc + '/' + page.dataset.page) {
        a.setAttribute('aria-current', 'page');
        var box = rail.getBoundingClientRect();
        var here = a.getBoundingClientRect();
        if (here.top < box.top || here.bottom > box.bottom) a.scrollIntoView({ block: 'center' });
      } else {
        a.removeAttribute('aria-current');
      }
    });
  }

  window.addEventListener('hashchange', route);

  /* ------------------------------------------------------------ keyboard */

  document.addEventListener('keydown', function (event) {
    var typing = /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName);

    if (event.key === '/' && !typing) {
      event.preventDefault();
      openSearch();
      return;
    }
    if (typing || dialog.open) return;

    if (event.key === 'ArrowRight') step(1);
    if (event.key === 'ArrowLeft') step(-1);
  });

  function step(direction) {
    var open = document.querySelector('.page.is-open');
    if (!open) return;
    var link = open.querySelector(direction > 0 ? '.next' : '.prev');
    if (link) location.hash = link.getAttribute('href');
  }

  /* ------------------------------------------------------------ contents drawer on phones */

  if (toggle) {
    toggle.addEventListener('click', function () {
      var open = rail.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(open));
    });
  }

  /* ------------------------------------------------------------ search */

  var index = null;

  function buildIndex() {
    if (index) return index;
    index = pages.map(function (page) {
      var body = page.cloneNode(true);
      body.querySelectorAll('.page-head, .page-foot').forEach(function (n) { n.remove(); });
      return {
        doc: page.dataset.doc,
        page: page.dataset.page,
        title: page.querySelector('h2').textContent,
        part: page.querySelector('.page-part').textContent,
        text: body.textContent.replace(/\s+/g, ' ').trim()
      };
    });
    return index;
  }

  function openSearch() {
    buildIndex();
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    input.value = '';
    results.innerHTML = '';
    input.focus();
  }

  function closeSearch() {
    if (dialog.open) dialog.close();
  }

  document.querySelector('.search-open').addEventListener('click', openSearch);

  input.addEventListener('input', function () {
    var query = input.value.trim().toLowerCase();
    if (query.length < 2) { results.innerHTML = ''; return; }

    var hits = [];
    buildIndex().forEach(function (item) {
      var at = item.text.toLowerCase().indexOf(query);
      if (at === -1) return;
      var score = item.title.toLowerCase().indexOf(query) === 0 ? 0 : 1;
      hits.push({ item: item, at: at, score: score });
    });

    hits.sort(function (a, b) { return a.score - b.score || a.at - b.at; });
    render(hits.slice(0, 30), query);
  });

  function render(hits, query) {
    if (!hits.length) {
      results.innerHTML = '<li class="empty">Nothing in the book says that.</li>';
      return;
    }
    results.innerHTML = hits.map(function (hit) {
      var item = hit.item;
      var start = Math.max(0, hit.at - 60);
      var snippet = (start ? '… ' : '') + item.text.slice(start, hit.at + 140).trim() + ' …';
      return '<li><a href="#/' + item.doc + '/' + item.page + '">' +
        '<span class="where">' + item.part + ' · page ' + item.page + '</span>' +
        '<span class="what">' + item.title + '</span>' +
        '<span class="snippet">' + escapeHtml(snippet) + '</span></a></li>';
    }).join('');
  }

  function escapeHtml(s) {
    return s.replace(/[&<>"]/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c];
    });
  }

  results.addEventListener('click', function (event) {
    if (event.target.closest('a')) closeSearch();
  });

  route();
})();
