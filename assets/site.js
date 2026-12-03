/* Mowing Spring Hill: forms, town picker, service-area map, blog filter */
(function () {
  'use strict';

  // ---- Quote & signup forms (Web3Forms) ----
  // Sends in the background and waits for Web3Forms to confirm, then opens
  // /thanks/ with a receipt built from the copy saved here. On an error the
  // visitor sees a message and can try again. Without JavaScript the form
  // posts normally and Web3Forms redirects to /thanks/.
  var RECEIPT_KEY = 'msh-receipt';
  var TIMEOUT_MS = 20000;
  function showError(form, msg) {
    var el = form.querySelector('.form-error');
    if (!el) {
      el = document.createElement('p');
      el.className = 'form-error';
      el.setAttribute('role', 'alert');
      var btn = form.querySelector('button[type="submit"]');
      form.insertBefore(el, btn ? btn.nextSibling : null);
    }
    el.textContent = msg;
    el.hidden = !msg;
  }
  document.querySelectorAll('form[data-receipt]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var bot = form.querySelector('input[name="botcheck"]');
      if (bot && bot.checked) return;
      var get = function (n) { var el = form.elements[n]; return el && el.value ? el.value.trim() : ''; };
      var btn = form.querySelector('button[type="submit"]');
      var label = btn ? btn.textContent : '';
      if (btn) { btn.disabled = true; btn.textContent = 'Sending...'; }
      showError(form, '');

      var data = {};
      new FormData(form).forEach(function (v, k) { if (k !== 'botcheck') data[k] = v; });
      var ctrl = window.AbortController ? new AbortController() : null;
      var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, TIMEOUT_MS);

      fetch(form.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(data),
        signal: ctrl ? ctrl.signal : undefined
      })
        .then(function (r) { return r.json(); })
        .then(function (res) {
          clearTimeout(timer);
          if (!res || res.success !== true) throw new Error((res && res.message) || 'not sent');
          try {
            sessionStorage.setItem(RECEIPT_KEY, JSON.stringify({
              kind: form.getAttribute('data-receipt'),
              name: get('name'), email: get('email'), town: get('service_area'),
              address: get('address'), service: get('service'), phone: get('phone')
            }));
          } catch (err) { /* private mode: the thanks page still shows its message */ }
          if (typeof window.gtag === 'function') {
            window.gtag('event', 'generate_lead', { form: form.getAttribute('data-receipt') });
          }
          window.location.href = '/thanks/';
        })
        .catch(function () {
          clearTimeout(timer);
          if (btn) { btn.disabled = false; btn.textContent = label; }
          showError(form, "Sorry, that didn't go through. Please check your connection and try again.");
        });
    });
  });

  // ---- Thanks page receipt ----
  var receipt = document.getElementById('receipt');
  if (receipt) {
    var data = null;
    try { data = JSON.parse(sessionStorage.getItem(RECEIPT_KEY) || 'null'); } catch (err) {}
    if (data) {
      var list = document.getElementById('receipt-list');
      var add = function (label, value) {
        if (!value) return;
        var dt = document.createElement('dt'); dt.textContent = label; dt.style.fontWeight = '600';
        var dd = document.createElement('dd'); dd.textContent = value; dd.style.margin = '0';
        list.appendChild(dt); list.appendChild(dd);
      };
      var lead = document.getElementById('thanks-lead');
      var note = document.getElementById('receipt-note');
      if (data.kind === 'newsletter') {
        document.querySelector('h1').textContent = "You're on the list!";
        lead.textContent = "You'll get the Spring Hill Local once a month. No spam.";
        add('Email', data.email);
        note.textContent = 'The newsletter will come to ' + data.email + '.';
      } else {
        add('Name', data.name);
        add('Email', data.email);
        add('Phone', data.phone);
        add('Service', data.service);
        add('Town', data.town);
        add('Address', data.address);
        note.textContent = 'We\'ll email your price to ' + data.email + ' within 48 hours. Keep an eye on your spam folder just in case.';
      }
      receipt.hidden = false;
    }
  }

  // ---- "Mowing <town>" links that pre-fill the quote form ----
  function setFormTown(name) {
    document.querySelectorAll('select[name="service_area"]').forEach(function (sel) {
      var has = Array.prototype.some.call(sel.options, function (o) { return o.value === name; });
      if (has) sel.value = name;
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
