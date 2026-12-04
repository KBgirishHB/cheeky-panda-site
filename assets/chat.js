/* "Ask Panda" chat widget. Talks to /api/chat (Cloudflare Pages Function); the AI key never reaches the browser. */
(function () {
  'use strict';
  var d = document, API = '/api/chat', WA = 'https://wa.me/918056280249';
  var history = [], busy = false;
  function el(tag, cls, txt) { var e = d.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; return e; }

  var fab = el('button', 'pc-fab'); fab.type = 'button'; fab.setAttribute('aria-haspopup', 'dialog');
  fab.appendChild(el('i')); fab.appendChild(d.createTextNode('Ask Panda'));

  var box = el('section', 'pc'); box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Chat with the Cheeky Panda assistant');
  var head = el('div', 'pc__head'), ttl = el('div');
  ttl.appendChild(el('b', '', 'Ask Panda')); ttl.appendChild(el('small', '', 'AI assistant · poses, outfits, studio'));
  var x = el('button', 'pc__x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Close chat');
  head.appendChild(ttl); head.appendChild(x);
  var log = el('div', 'pc__log'); log.setAttribute('aria-live', 'polite');
  var chips = el('div', 'pc__chips');
  ['Poses for Modern Western', 'What to wear for Outdoor Wild', 'Expressions for Portfolio Indoor', 'Ideas for Conceptual Studio', 'How do I register?'].forEach(function (q) {
    var b = el('button', '', q); b.type = 'button'; b.addEventListener('click', function () { ask(q); }); chips.appendChild(b);
  });
  var form = el('form', 'pc__form'), ta = el('textarea'), go = el('button', '', 'Send');
  ta.placeholder = 'Ask about poses, outfits, the studio…'; ta.maxLength = 600; ta.rows = 1; ta.setAttribute('aria-label', 'Your question'); go.type = 'submit';
  form.appendChild(ta); form.appendChild(go);
  var note = el('p', 'pc__note', 'AI answers can be wrong. Please don’t share personal details here.');
  box.appendChild(head); box.appendChild(log); box.appendChild(chips); box.appendChild(form); box.appendChild(note);
  d.body.appendChild(fab); d.body.appendChild(box);

  function say(txt, who) {
    var m = el('div', 'pc__m pc__m--' + who, txt); log.appendChild(m); log.scrollTop = log.scrollHeight; return m;
  }
  function open() {
    box.hidden = false; fab.hidden = true;
    if (!log.childNodes.length) say('Hi! I’m Panda, the Cheeky Panda Photography assistant. Ask me about the studio, or how to pose, what expression to try and what to wear for any shoot style.', 'bot');
    ta.focus();
  }
  function close() { box.hidden = true; fab.hidden = false; fab.focus(); }
  fab.addEventListener('click', open); x.addEventListener('click', close);
  box.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });

  function ask(q) {
    q = (q || '').trim(); if (!q || busy) return;
    busy = true; go.disabled = true; chips.hidden = true; ta.value = '';
    say(q, 'me'); history.push({ role: 'user', content: q });
    var wait = say('Panda is typing…', 'bot pc__m--wait');
    fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: history.slice(-10) }) })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); })
      .then(function (j) {
        if (!j || !j.reply) return Promise.reject('empty');
        wait.className = 'pc__m pc__m--bot'; wait.textContent = j.reply;
        history.push({ role: 'assistant', content: j.reply });
      })
      .catch(function () {
        history.pop();
        wait.className = 'pc__m pc__m--bot';
        wait.textContent = 'Sorry, I can’t answer right now. Please try again in a minute, or message the team on WhatsApp: ';
        var a = el('a', '', '+91 80562 80249'); a.href = WA; a.target = '_blank'; a.rel = 'noopener'; a.style.textDecoration = 'underline'; wait.appendChild(a);
      })
      .then(function () { busy = false; go.disabled = false; log.scrollTop = log.scrollHeight; ta.focus(); });
  }
  form.addEventListener('submit', function (e) { e.preventDefault(); ask(ta.value); });
  ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(ta.value); } });
})();
