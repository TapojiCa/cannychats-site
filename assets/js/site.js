/* Canny Chats — small progressive enhancements. The site works without this file. */
{
  // ---- Mobile menu
  const btn = document.querySelector('.menu-btn');
  const menu = document.getElementById('site-menu');
  if (btn && menu) {
    const close = () => { menu.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); };
    btn.addEventListener('click', () => {
      const open = menu.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(open));
      if (open) menu.querySelector('a')?.focus();
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && menu.classList.contains('open')) { close(); btn.focus(); }
    });
    matchMedia('(min-width: 961px)').addEventListener('change', close);
  }

  // ---- Programs filter (also follows #entrepreneurship, #creativity, #challenges, #live)
  const filters = document.querySelectorAll('[data-filter]');
  if (filters.length) {
    const cards = document.querySelectorAll('.prog');
    const intros = document.querySelectorAll('.cat-intro');
    const wrap = document.querySelector('.programs');
    const live = document.getElementById('filter-status');
    const apply = (cat, announce) => {
      if (![...filters].some(f => f.dataset.filter === cat)) cat = 'all';
      filters.forEach(f => f.setAttribute('aria-pressed', String(f.dataset.filter === cat)));
      let n = 0;
      cards.forEach(c => { const show = cat === 'all' || c.dataset.cat === cat; c.hidden = !show; if (show) n++; });
      intros.forEach(i => { i.hidden = !(cat === 'all' || i.dataset.cat === cat); });
      wrap.classList.toggle('filtered', cat !== 'all');
      if (announce && live) {
        const label = [...filters].find(f => f.dataset.filter === cat).textContent.trim();
        live.textContent = label + ': ' + n.toLocaleString(document.documentElement.lang === 'en' ? 'en' : 'ar-IQ');
      }
    };
    filters.forEach(f => f.addEventListener('click', () => {
      apply(f.dataset.filter, true);
      const hash = f.dataset.filter === 'all' ? '' : '#' + f.dataset.filter;
      try { history.replaceState(null, '', location.pathname + location.search + hash); } catch (e) { /* sandboxed preview */ }
    }));
    const fromHash = () => apply(decodeURIComponent(location.hash.slice(1)) || 'all', false);
    window.addEventListener('hashchange', fromHash);
    fromHash();
  }

  // ---- Registration form
  const form = document.getElementById('reg-form');
  if (form) {
    const T = JSON.parse(document.getElementById('form-i18n').textContent);
    const summary = document.getElementById('err-summary');
    const result = document.getElementById('form-result');
    const submit = form.querySelector('[type=submit]');
    const endpoint = form.dataset.endpoint;

    const check = field => {
      const name = field.dataset.field;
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
      const err = document.getElementById('err-' + name);
      field.classList.toggle('invalid', !!msg);
      inputs.forEach(i => i.setAttribute('aria-invalid', msg ? 'true' : 'false'));
      if (err) { err.textContent = msg; err.hidden = !msg; }
      return msg;
    };

    form.querySelectorAll('.field').forEach(f => f.addEventListener('change', () => {
      if (f.classList.contains('invalid')) check(f);
    }));

    form.addEventListener('submit', async e => {
      e.preventDefault();
      result.textContent = '';
      const problems = [];
      form.querySelectorAll('.field[data-field]').forEach(f => {
        const msg = check(f);
        if (msg) {
          const target = f.querySelector('input, textarea');
          const label = (f.querySelector('legend, label')?.textContent || '').replace('*', '').trim();
          problems.push(`<li><a href="#${target.id || ''}" data-focus="${f.dataset.field}">${label.replace(/[<>&]/g, '')}</a></li>`);
        }
      });
      if (problems.length) {
        summary.querySelector('ul').innerHTML = problems.join('');
        summary.hidden = false;
        summary.querySelectorAll('a').forEach(a => a.addEventListener('click', ev => {
          ev.preventDefault();
          form.querySelector(`[data-field="${a.dataset.focus}"] input, [data-field="${a.dataset.focus}"] textarea`)?.focus();
        }));
        summary.focus();
        return;
      }
      summary.hidden = true;

      if (form.company && form.company.value) return; // spam trap filled: quietly ignore

      if (!endpoint) { result.textContent = T.not_connected; return; }

      submit.disabled = true;
      const label = submit.firstChild.textContent;
      submit.firstChild.textContent = T.sending;
      try {
        // Sent as a plain form post: the Airtable webhook accepts it without a CORS preflight.
        const data = new URLSearchParams();
        for (const [k, v] of new FormData(form)) if (k !== 'company') data.append(k, v);
        data.append('page', location.href);
        await fetch(endpoint, { method: 'POST', mode: 'no-cors', body: data });
        form.hidden = true;
        const ok = document.getElementById('form-success');
        ok.hidden = false;
        ok.focus();
      } catch (err) {
        result.textContent = T.failed;
      } finally {
        submit.disabled = false;
        submit.firstChild.textContent = label;
      }
    });
  }
}
