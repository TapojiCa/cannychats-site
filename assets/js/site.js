/* Canny Chats: mobile menu + forms. The pages work without this file. */
(() => {
  const loadedAt = Date.now();
  // Refuse to run inside someone else's frame (clickjacking).
  if (window.top !== window.self) { try { window.top.location = window.self.location.href; } catch (_) { document.documentElement.hidden = true; } }
  const btn = document.querySelector('.menu-btn');
  const menu = document.getElementById('site-menu');
  if (btn && menu) {
    const close = () => { menu.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); };
    btn.addEventListener('click', () => {
      const open = menu.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('open')) { close(); btn.focus(); } });
    matchMedia('(min-width: 901px)').addEventListener('change', close);
  }

  document.querySelectorAll('form[data-endpoint]').forEach(form => {
    const T = JSON.parse(document.getElementById(form.dataset.i18n || 'form-i18n').textContent);
    const summary = form.querySelector('.err-summary');
    const result = form.querySelector('.form-result');
    const submit = form.querySelector('[type=submit]');
    const success = document.getElementById(form.dataset.success);

    const check = field => {
      const type = field.dataset.type;
      const inputs = field.querySelectorAll('input, textarea');
      let msg = '';
      if (field.tagName === 'FIELDSET') {
        if (field.dataset.required && ![...inputs].some(i => i.checked)) msg = T.choose;
      } else {
        const el = inputs[0];
        const v = el.value.trim();
        if (type === 'consent') { if (!el.checked) msg = T.consent; }
        else if (field.dataset.required && !v) msg = T.required;
        else if (v && type === 'phone' && v.replace(/[^\d٠-٩۰-۹]/g, '').length < 7) msg = T.phone;
        else if (v && type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) msg = T.email;
      }
      const err = field.querySelector('.err');
      field.classList.toggle('invalid', !!msg);
      inputs.forEach(i => i.setAttribute('aria-invalid', msg ? 'true' : 'false'));
      if (err) { err.textContent = msg; err.hidden = !msg; }
      return msg;
    };

    form.querySelectorAll('.field[data-field]').forEach(f => f.addEventListener('change', () => { if (f.classList.contains('invalid')) check(f); }));

    form.addEventListener('submit', async e => {
      e.preventDefault();
      result.textContent = '';
      const problems = [];
      form.querySelectorAll('.field[data-field]').forEach(f => {
        const msg = check(f);
        if (msg) {
          const target = f.querySelector('input, textarea');
          const label = (f.querySelector('legend, label')?.textContent || '').replace('*', '').trim();
          problems.push({ id: target.id, label });
        }
      });
      if (problems.length) {
        const list = summary.querySelector('ul');
        list.replaceChildren(...problems.map(p => {
          const li = document.createElement('li'), a = document.createElement('a');
          a.href = '#' + p.id; a.textContent = p.label; li.append(a); return li;
        }));
        summary.hidden = false;
        summary.focus();
        return;
      }
      summary.hidden = true;
      if (form.company && form.company.value) return; // spam trap
      // Bots fill and send forms within seconds of loading; people don't.
      if (Date.now() - loadedAt < 4000) { result.textContent = T.failed; return; }
      // One submission per minute from the same browser.
      let last = 0;
      try { last = Number(localStorage.getItem('cc-last-post') || 0); } catch (_) {}
      if (Date.now() - last < 60000) { result.textContent = T.failed; return; }

      submit.disabled = true;
      const label = submit.textContent;
      submit.textContent = T.sending;
      try {
        // A plain form post: the Airtable webhook accepts it without a CORS preflight.
        const data = new URLSearchParams();
        for (const [k, v] of new FormData(form)) if (k !== 'company') data.append(k, v);
        data.append('page', location.href);
        await fetch(form.dataset.endpoint, { method: 'POST', mode: 'no-cors', body: data });
        try { localStorage.setItem('cc-last-post', String(Date.now())); } catch (_) {}
        form.hidden = true;
        success.hidden = false;
        success.focus();
      } catch (err) {
        result.textContent = T.failed;
      } finally {
        submit.disabled = false;
        submit.textContent = label;
      }
    });
  });
})();

/* App: offline support and install button. */
(() => {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => {}); });
  }
  const standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  if (standalone) document.documentElement.classList.add('is-app');
  const installBtns = document.querySelectorAll('[data-install]');
  document.querySelectorAll('[data-installed]').forEach(el => { el.hidden = !standalone; });
  let deferred = null;
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault(); deferred = e;
    if (!standalone) installBtns.forEach(b => { b.hidden = false; });
  });
  installBtns.forEach(b => b.addEventListener('click', async () => {
    if (!deferred) return;
    deferred.prompt();
    try { await deferred.userChoice; } catch (_) {}
    deferred = null; installBtns.forEach(x => { x.hidden = true; });
  }));
  window.addEventListener('appinstalled', () => {
    installBtns.forEach(x => { x.hidden = true; });
    document.querySelectorAll('[data-installed]').forEach(el => { el.hidden = false; });
  });
})();
