/* Model registration: details -> pick up to 3 projects -> save to Google Sheet -> thank you + WhatsApp draft */
(function () {
  'use strict';
  var d = document, $ = function (s, c) { return (c || d).querySelector(s); },
      $$ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };
  var MAX = 3, WA = '918056280249';
  var form = $('#reg'), s1 = $('#step-1'), s2 = $('#step-2'), s3 = $('#step-3');
  var ENDPOINT = form.getAttribute('data-endpoint');
  var steps = $$('#steps li'), err1 = $('#err-1'), err2 = $('#err-2');
  var cards = $$('.proj'), grid = $('#projects'), count = $('#pick-count'), toastEl = $('#toast'), toastT;

  $('#year').textContent = new Date().getFullYear();
  s2.hidden = true; s3.hidden = true;

  function toast(msg) {
    toastEl.textContent = msg; toastEl.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('on'); }, 2600);
  }
  function mark(n) { steps.forEach(function (li, i) { if (i === n - 1) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); }); }
  function toTop() { window.scrollTo({ top: $('#register').getBoundingClientRect().top + window.pageYOffset, behavior: 'auto' }); }
  function show(n) {
    [s1, s2, s3].forEach(function (el, i) { el.hidden = i !== n - 1; el.classList.toggle('is-in', i === n - 1); });
    mark(n); toTop();
    var h = $('h2', [s1, s2, s3][n - 1]); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
  }

  /* ----- step 1 validation ----- */
  function checkStep1() {
    var first = null, msg = '';
    $$('.bad', s1).forEach(function (el) { el.classList.remove('bad'); });
    $$('input[required], textarea[required]', s1).forEach(function (el) {
      if (el.type === 'checkbox') return;
      if (!el.value.trim() || !el.checkValidity()) {
        el.classList.add('bad');
        if (!first) { first = el; msg = el.type === 'email' ? 'Please enter a valid email address.' : el.type === 'tel' ? 'Please enter your phone number (digits only).' : 'Please fill in the highlighted fields.'; }
      }
    });
    var styles = $('#styles');
    if (!$$('input:checked', styles).length) { styles.classList.add('bad'); if (!first) { first = $('input', styles); msg = 'Pick at least one shoot style you’re open to.'; } }
    if (!first && !$('#adult').checked) { first = $('#adult'); msg = 'You need to be 18 or older to register.'; }
    if (!first && !$('#consent').checked) { first = $('#consent'); msg = 'Please agree to the photo release to continue.'; }
    err1.textContent = msg;
    if (first) { first.focus(); return false; }
    return true;
  }
  function next() { if (checkStep1()) show(2); }
  $('#to-2').addEventListener('click', next);
  form.addEventListener('submit', function (e) { e.preventDefault(); if (!s1.hidden) next(); });
  $('#back-1').addEventListener('click', function () { show(1); });
  s1.addEventListener('input', function (e) { if (e.target.classList) e.target.classList.remove('bad'); });
  $('#styles').addEventListener('change', function () { this.classList.remove('bad'); });

  /* ----- step 2: choose up to three ----- */
  function picked() { return cards.filter(function (c) { return c.getAttribute('aria-pressed') === 'true'; }).map(function (c) { return c.getAttribute('data-name'); }); }
  function refresh() {
    var n = picked().length;
    count.textContent = n + ' / ' + MAX + ' chosen';
    grid.classList.toggle('is-full', n >= MAX);
  }
  cards.forEach(function (c) {
    c.addEventListener('click', function () {
      var on = c.getAttribute('aria-pressed') === 'true';
      if (!on && picked().length >= MAX) { toast('Three is the limit — unpick one first.'); return; }
      c.setAttribute('aria-pressed', String(!on));
      err2.textContent = ''; refresh();
    });
  });

  /* ----- collect + send ----- */
  function val(n) { return (form.elements[n].value || '').trim(); }
  // A cell that starts with = + - @ would run as a formula in the sheet: strip those.
  function clean(s) { return s.replace(/^[=+\-@\s]+/, ''); }
  function collect() {
    return {
      first: clean(val('first')), last: clean(val('last')), email: clean(val('email')),
      phone: '(' + val('area') + ') ' + val('phone'),
      city: clean(val('city')), state: clean(val('state')), about: clean(val('about')),
      styles: $$('#styles input:checked').map(function (i) { return i.value; }).join(', '),
      projects: picked().join(', ')
    };
  }
  function waLink(x) {
    var msg = [
      'Hi Cheeky Panda! I have just registered as a model.', '',
      'Name: ' + x.first + ' ' + x.last,
      'Phone: ' + x.phone,
      'Email: ' + x.email,
      'City: ' + x.city + (x.state ? ', ' + x.state : ''),
      'About me: ' + x.about,
      'Shoot styles: ' + x.styles,
      'Projects I picked: ' + x.projects,
      'Available date: ', '',
      'My recent photos / portfolio are attached.'
    ].join('\n');
    return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(msg);
  }
  function finish(x) {
    $('#done-name').textContent = x.first || 'friend';
    $('#done-picks').textContent = x.projects;
    $('#wa').href = waLink(x);
    form.hidden = true; s3.hidden = false; s3.classList.add('is-in');
    mark(3); toTop(); s3.focus({ preventScroll: true });
  }
  $('#send').addEventListener('click', function () {
    if (!picked().length) { err2.textContent = 'Pick at least one project (up to three).'; return; }
    if (!checkStep1()) { show(1); return; }
    var x = collect(), btn = this, label = btn.firstChild.textContent;
    if (val('website')) { finish(x); return; }            // honeypot: bots get a thank-you, nothing is saved
    btn.disabled = true; btn.firstChild.textContent = 'Sending… '; err2.textContent = '';
    var body = new URLSearchParams(); Object.keys(x).forEach(function (k) { body.append(k, x[k]); });
    fetch(ENDPOINT, { method: 'POST', mode: 'no-cors', body: body })
      .then(function () { finish(x); })
      .catch(function () {
        btn.disabled = false; btn.firstChild.textContent = label;
        err2.textContent = 'Couldn’t send — please check your internet and try again.';
      });
  });

  refresh();
})();
