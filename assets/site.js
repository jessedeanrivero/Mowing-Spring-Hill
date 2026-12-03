/* Mowing Spring Hill: forms, town picker, service-area map, blog filter */
(function () {
  'use strict';

  // ---- Quote & signup forms (FormSubmit, sent in the background) ----
  // Each form lives in a box [data-form-box] next to a hidden [data-sent] message.
  // If the background send fails, the form falls back to a normal submit.
  document.querySelectorAll('form[data-ajax]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var honey = form.querySelector('input[name="_honey"]');
      if (honey && honey.value) return;
      var btn = form.querySelector('button[type="submit"]');
      var label = btn ? btn.textContent : '';
      if (btn) { btn.disabled = true; btn.textContent = 'Sending...'; }
      var url = form.action.replace('formsubmit.co/', 'formsubmit.co/ajax/');
      fetch(url, { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(form) })
        .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (res) {
          if (!res.ok || String(res.j.success) !== 'true') throw new Error('not sent');
          var box = form.closest('[data-form-box]');
          var sent = box && box.querySelector('[data-sent]');
          if (sent) { form.hidden = true; sent.hidden = false; sent.focus && sent.focus(); }
          else { window.location.href = '/thanks/'; }
          if (typeof window.gtag === 'function') window.gtag('event', 'generate_lead', { form: form.getAttribute('data-ajax') || 'quote' });
        })
        .catch(function () {
          if (btn) { btn.disabled = false; btn.textContent = label; }
          HTMLFormElement.prototype.submit.call(form);
        });
    });
  });

  // ---- "Mowing <town>" links that pre-fill the quote form ----
  function setFormTown(name) {
    document.querySelectorAll('select[name="service_area"]').forEach(function (sel) {
      var has = Array.prototype.some.call(sel.options, function (o) { return o.value === name; });
      if (has) sel.value = name;
    });
    // re-open a form that was already sent so the new town can be requested
    document.querySelectorAll('[data-form-box]').forEach(function (box) {
      var form = box.querySelector('form');
      var sent = box.querySelector('[data-sent]');
      if (form && sent && form.hidden) { form.hidden = false; sent.hidden = true; form.reset(); }
    });
  }
  document.querySelectorAll('[data-pick-town]').forEach(function (el) {
    el.addEventListener('click', function () { setFormTown(el.getAttribute('data-pick-town')); });
  });

  // ---- Service-area map ----
  var panels = document.querySelectorAll('[data-panel]');
  if (panels.length) {
    var choose = function (name) {
      panels.forEach(function (p) { p.hidden = p.getAttribute('data-panel') !== name; });
      document.querySelectorAll('[data-town]').forEach(function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-town') === name ? 'true' : 'false');
      });
      setFormTown(name);
    };
    document.querySelectorAll('[data-town]').forEach(function (b) {
      b.addEventListener('click', function () { choose(b.getAttribute('data-town')); });
    });
  }

  // ---- Blog category filter ----
  var cats = document.querySelectorAll('[data-cat-filter]');
  if (cats.length) {
    cats.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var cat = btn.getAttribute('data-cat-filter');
        cats.forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
        document.querySelectorAll('[data-cat]').forEach(function (card) {
          card.hidden = !(cat === 'All posts' || card.getAttribute('data-cat') === cat);
        });
      });
    });
  }
})();
