// Snip & Sprout Co. Every page reads fine without this file; it adds the live parts.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const framed = window.self !== window.top;           // true inside a preview frame
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let MAIL = 'snipandsproutco@gmail.com';              // her saved email takes its place when info.js has it
  document.addEventListener('sw-info', (e) => {
    const c = (e.detail && e.detail.contact) || {};
    if (c.email) MAIL = c.email;
    if (c.phone) $$('[data-phone-spot]').forEach((el) => { el.hidden = false; });
  });
  const mail = (subject, body) => 'mailto:' + MAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  const go = (href) => { if (framed) window.open(href, '_blank', 'noopener'); else location.href = href; };
  // Stray Wolf's service, SW Core, at the address on el (data-api). When no answer comes, or what answers isn't SW Core
  // (a web page, a filter's block page), it is asked once more at data-api-backup, which is then used for the visit.
  let coreBackup = false;
  const core = (el, path, init) => {
    const backup = el.dataset.apiBackup || '', at = coreBackup && backup ? backup : el.dataset.api;
    return fetch(at + path, init).then((r) => { if (backup && at !== backup && /^text\//i.test(r.headers.get('content-type') || '')) throw r; return r; })
      .catch((e) => { if (!backup || at === backup) throw e; return fetch(backup + path, init).then((r) => { coreBackup = true; return r; }); });
  };
  // A round pause and play button for something that moves by itself; change(held) is told each time it is pressed.
  const pauseButton = (cls, what, change) => {
    const btn = document.createElement('button'); let held = false;
    btn.type = 'button';
    btn.className = cls;
    btn.innerHTML = '<svg class="i-pause" viewBox="0 0 14 14" aria-hidden="true"><path fill="currentColor" d="M3 2h3v10H3zM8 2h3v10H8z"/></svg>'
      + '<svg class="i-play" viewBox="0 0 14 14" aria-hidden="true"><path fill="currentColor" d="M4 2l8 5-8 5z"/></svg>';
    const label = () => { btn.setAttribute('aria-label', (held ? 'Play ' : 'Pause ') + what); btn.classList.toggle('is-held', held); };
    btn.addEventListener('click', () => { held = !held; label(); change(held); });
    label();
    return btn;
  };

  $$('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });
  // One quiet line that screen readers read out when something changes without the page moving.
  const said = document.createElement('p'); said.className = 'sr'; said.setAttribute('role', 'status'); document.body.append(said);
  const say = (words) => { said.textContent = ''; setTimeout(() => { said.textContent = words; }, 60); };

  /* ---------- entrances ---------- */
  const ins = $$('[data-in]');
  ins.forEach((el) => { const sib = [...el.parentElement.children].filter((c) => c.hasAttribute('data-in')); el.style.setProperty('--d', Math.min(sib.indexOf(el), 5) * 0.08 + 's'); });
  if ('IntersectionObserver' in window && !calm) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    ins.forEach((el) => io.observe(el));
  } else ins.forEach((el) => el.classList.add('in'));

  /* ---------- her shop across the top of the footer ----------
     The footer shows shop-scene.svg as a still picture. Here the same drawing is put in inline so it can move:
     the watering can comes in from the left, stops over each plant on screen and waters it, and the plant grows
     (the first time; after that it just perks up). It plays while the footer is on screen, comes round again
     every so often, and has a pause button. Anyone who asked for less motion keeps the still picture. */
  const shop = $('[data-shop-scene]');
  if (shop && !calm && 'IntersectionObserver' in window && 'getAnimations' in Element.prototype) {
    const still = $('img', shop);
    fetch(still.currentSrc || still.src, { cache: 'force-cache' })
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error(r.status))))
      .then((text) => {
        const art = new DOMParser().parseFromString(text, 'image/svg+xml').documentElement;
        if (art.nodeName !== 'svg') return;
        const svg = document.importNode(art, true);
        svg.setAttribute('aria-hidden', 'true');
        svg.setAttribute('focusable', 'false');
        still.replaceWith(svg);
        water(shop, svg);
      })
      .catch(() => {});   // the still picture stays
  }
  function water(box, svg) {
    const W = 2400, H = 214;                       // the drawing's size (its viewBox)
    const SPEED = 0.2, STAY = 950, REST = 7000;   // units a millisecond; time over each plant; pause between rounds
    const can = $('.sc-can', svg), tilt = $('.sc-can__tilt', svg), rain = $('.sc-rain', svg);
    const plants = $$('.sp', svg).map((el) => {
      const grow = $('.sp__grow', el), [ox, oy] = grow.dataset.o.split(' ');
      grow.style.transformOrigin = ox + 'px ' + oy + 'px';
      return { x: +el.dataset.x, top: +el.dataset.top, grow };
    });
    const GROW = [{ transform: 'scale(.14, .1)' }, { transform: 'scale(1.03, 1.06)', offset: 0.7 }, { transform: 'none' }];
    const PERK = [{ transform: 'none' }, { transform: 'scale(1.02, 1.05)', offset: 0.4 }, { transform: 'none' }];
    let run = [], first = true, onScreen = false, held = false;

    // The part of the drawing on screen: it is cropped at the sides to fill the footer's width.
    const seen = () => {
      const r = svg.getBoundingClientRect(), half = r.width / Math.max(r.width / W, r.height / H) / 2;
      return [W / 2 - half, W / 2 + half];
    };
    const sync = () => svg.getAnimations({ subtree: true }).forEach((a) => {
      if (onScreen && !held) { if (a.playState === 'paused') a.play(); } else a.pause();
    });
    const round = () => {
      run.forEach((a) => a.cancel());
      const [from, to] = seen();
      const stops = plants.filter((p) => p.x > from + 40 && p.x < to - 40);
      // the can's path: in from the left, a stop over each plant (high enough to clear it), out to the right
      const frames = [{ x: from - 140, y: 96, t: 0 }];
      let t = 0;
      const go = (x, y) => { const last = frames[frames.length - 1]; t += Math.hypot(x - last.x, y - last.y) / SPEED; frames.push({ x, y, t }); };
      stops.forEach((p) => { go(p.x - 64, Math.min(150, Math.max(84, p.top - 26))); p.at = t; t += STAY; frames.push({ ...frames[frames.length - 1], t }); });
      go(to + 80, 96);
      const total = t, at = (ms) => Math.min(1, Math.max(0, ms / total));
      const tip = [{ transform: 'rotate(0deg)', offset: 0 }], pour = [{ opacity: 0, offset: 0 }];
      stops.forEach((p) => {
        tip.push({ transform: 'rotate(0deg)', offset: at(p.at) }, { transform: 'rotate(26deg)', offset: at(p.at + 260) },
          { transform: 'rotate(26deg)', offset: at(p.at + STAY - 260) }, { transform: 'rotate(0deg)', offset: at(p.at + STAY) });
        pour.push({ opacity: 0, offset: at(p.at + 200) }, { opacity: 1, offset: at(p.at + 320) },
          { opacity: 1, offset: at(p.at + STAY - 300) }, { opacity: 0, offset: at(p.at + STAY - 160) });
      });
      tip.push({ transform: 'rotate(0deg)', offset: 1 }); pour.push({ opacity: 0, offset: 1 });
      const timing = { duration: total, fill: 'both' };
      run = [
        can.animate(frames.map((f) => ({ transform: `translate(${f.x}px, ${f.y}px)`, offset: at(f.t), easing: 'ease-in-out' })), timing),
        tilt.animate(tip, timing),
        rain.animate(pour, timing),
        ...stops.map((p) => p.grow.animate(first ? GROW : PERK,
          { duration: first ? 1400 : 900, delay: p.at + 380, fill: 'backwards', easing: 'cubic-bezier(.3, .7, .3, 1)' })),
      ];
      const rest = can.animate([{ opacity: 1 }, { opacity: 1 }], { duration: REST, delay: total });   // a quiet spell before the next round
      run.push(rest);
      rest.finished.then(() => { first = false; round(); }, () => {});
      sync();
    };

    box.append(pauseButton('shop-scene__toggle', 'the shop animation', (h) => { held = h; sync(); }));

    round();
    new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; sync(); }, { threshold: 0.35 }).observe(box);
  }


  /* ---------- add to my calendar ---------- */
  $$('[data-cal]').forEach((cal) => {
    const b = $('button', cal);
    if (framed) $$('[data-ics]', cal).forEach((a) => a.remove());   // file downloads are blocked inside a preview frame
    b.addEventListener('click', (e) => { e.stopPropagation(); const on = cal.classList.toggle('is-open'); b.setAttribute('aria-expanded', on); });
    document.addEventListener('click', (e) => { if (!cal.contains(e.target)) { cal.classList.remove('is-open'); b.setAttribute('aria-expanded', 'false'); } });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { cal.classList.remove('is-open'); b.setAttribute('aria-expanded', 'false'); } });
  });

  /* ---------- one frame, contents change ----------
     The photo changes by itself every few seconds while the frame is on screen, and its round button pauses
     that. A tap on the photo shows the next one. The caption is read out only when a visitor changes the
     photo, never on the timer. Anyone who asked for less motion gets no timer, so no button either. */
  const frame = $('[data-frame]');
  if (frame) {
    const pics = $$('img', frame), cap = $('[data-frame-cap]'); let i = 0, timer, held = calm, seen = false;
    const next = (byHand) => {
      i = (i + 1) % pics.length;
      pics.forEach((p, k) => p.classList.toggle('is-on', k === i));
      cap.setAttribute('aria-live', byHand ? 'polite' : 'off');
      cap.textContent = pics[i].dataset.cap;
      frame.setAttribute('aria-label', pics[i].alt + '. Show the next photo');
    };
    const play = () => { clearInterval(timer); if (seen && !held) timer = setInterval(() => { if (!document.hidden) next(false); }, 3200); };
    frame.addEventListener('click', () => { next(true); play(); });
    if (!calm && 'IntersectionObserver' in window) {
      frame.after(pauseButton('frame__toggle', 'the changing photos', (h) => { held = h; play(); }));
      new IntersectionObserver(([e]) => { seen = e.isIntersecting; play(); }).observe(frame);
    }
  }

  /* ---------- the Gallery's photo viewer ----------
     Each tile links to the whole photo. Here a tap opens it in a full-screen viewer instead, with her caption,
     previous and next buttons, the arrow keys and a swipe; Esc, the close button or a tap beside the photo
     closes it and puts you back on the same tile. */
  const lb = $('[data-lb]');
  if (lb && typeof lb.showModal === 'function') {
    const items = $$('.gal__item'), img = $('[data-lb-img]', lb), cap = $('[data-lb-cap]', lb), num = $('[data-lb-n]', lb);
    const wrap = (i) => (i + items.length) % items.length;
    let at = 0, x0 = null, swiped = false;
    img.addEventListener('load', () => img.classList.toggle('is-loading', false));
    const show = (i) => {
      at = wrap(i);
      const a = items[at];
      img.classList.toggle('is-loading', true);
      img.src = a.href;
      img.alt = $('img', a).alt;
      cap.textContent = a.dataset.cap;
      num.textContent = (at + 1) + ' of ' + items.length;
      [at - 1, at + 1].forEach((k) => { new Image().src = items[wrap(k)].href; });   // the next ones, ready
    };
    items.forEach((a, i) => a.addEventListener('click', (e) => { e.preventDefault(); show(i); lb.showModal(); }));
    $$('[data-lb-step]', lb).forEach((b) => b.addEventListener('click', () => show(at + Number(b.dataset.lbStep))));
    $('[data-lb-close]', lb).addEventListener('click', () => lb.close());
    lb.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') show(at - 1);
      else if (e.key === 'ArrowRight') show(at + 1);
    });
    lb.addEventListener('pointerdown', (e) => { x0 = e.clientX; swiped = false; });
    lb.addEventListener('pointerup', (e) => {
      if (x0 !== null && Math.abs(e.clientX - x0) > 50) { swiped = true; show(at + (e.clientX < x0 ? 1 : -1)); }
      x0 = null;
    });
    lb.addEventListener('click', (e) => {   // a tap beside the photo closes it (not the end of a swipe)
      if (!swiped && (e.target === lb || e.target.classList.contains('lb__fig'))) lb.close();
    });
    lb.addEventListener('close', () => items[at].focus());
  }

  /* ---------- the next workshop ----------
     The pages carry both the next workshop (data-ws-next) and the words for between workshops (data-ws-between).
     The day after the workshop in build.mjs has ended, the between words show, even on a page built before. When
     Dani has a class with a date ahead in her shop list, its name, day, time, price and checkout fill the next
     workshop parts instead, so a new date shows without a rebuild. */
  const wsEnd = $('[data-ws-end]');
  if (wsEnd) {
    const show = (next) => {
      $$('[data-ws-next]').forEach((el) => { el.hidden = !next; });
      $$('[data-ws-between]').forEach((el) => { el.hidden = next; });
      const band = $('#workshop'); if (band) band.setAttribute('aria-labelledby', next ? 'ws-title' : 'ws-title-b');
    };
    if (new Date(wsEnd.dataset.wsEnd) < new Date()) show(false);
    const api = $('script[data-api][src$="shop.js"]');
    if (api) core(api, '/api/shop?site=' + encodeURIComponent(api.dataset.site)).then((r) => (r.ok ? r.json() : null)).then((d) => {
      // A class's date is the shop's own local time, written 2026-12-06T13:00.
      const at = (x) => { const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(x.when || ''); return m ? new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5]) : null; };
      const next = ((d && d.ok && d.items) || []).filter((x) => x.kind === 'class' && !x.soldOut && at(x) > new Date()).sort((a, b) => at(a) - at(b))[0];
      if (!next) return;
      const when = at(next), cents = [next.price, ...(next.options || []).flatMap((o) => (o.choices || []).map((c) => c.price))].filter((n) => n != null);
      const words = {
        title: next.name,
        day: when.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }),
        time: when.toLocaleTimeString('en-US', { hour: 'numeric', minute: when.getMinutes() ? '2-digit' : undefined }),
        from: cents.length ? '$' + (Math.min(...cents) / 100).toLocaleString('en-US', { maximumFractionDigits: 2 }) : '',
      };
      Object.entries(words).forEach(([k, v]) => { if (v) $$(`[data-ws-f="${k}"]`).forEach((el) => { el.textContent = v; }); });
      // its own calendar link; the .ics file belongs to the workshop the site was built with
      const end = new Date(when.getTime() + 3600000), z = (t) => t.toISOString().replace(/[-:]|\.\d{3}/g, '');
      $$('[data-ws-gcal]').forEach((a) => { const u = new URL(a.href); u.searchParams.set('text', next.name + ' at Snip & Sprout Co.'); u.searchParams.set('dates', z(when) + '/' + z(end)); a.href = u.href; });
      $$('[data-ics]').forEach((a) => a.remove());
      show(true);
    }).catch(() => {});
  }

  /* ---------- copy the address ---------- */
  $$('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
    const text = b.dataset.copy, was = b.textContent; let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; } catch (e) {
      const t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select();
      try { ok = document.execCommand('copy'); } catch (e2) { ok = false; } t.remove();
    }
    b.textContent = ok ? 'Copied. See you soon!' : text; setTimeout(() => { b.textContent = was; }, 2600);
    say(ok ? 'Address copied' : 'The address is ' + text);
  }));

  /* ---------- private event inquiry ---------- */
  $$('[data-stepper]').forEach((st) => {
    const input = $('input', st), [minus, plus] = $$('button', st);
    minus.addEventListener('click', () => { input.value = Math.max(1, (+input.value || 1) - 1); });
    plus.addEventListener('click', () => { input.value = (+input.value || 0) + 1; });
  });
  /* The inquiry goes straight to Dani through Stray Wolf's website form (SW Core) while that form is On for her:
     the message reaches her inbox and her Client Portal, and a thank-you shows here. While it is Testing the email
     opens as before and a copy goes to Stray Wolf only. Off, or the service can't be reached: the email opens,
     with everything filled in. */
  const inq = $('[data-inquiry]');
  if (inq) {
    const api = inq.dataset.api, site = inq.dataset.site, opened = Date.now();
    const note = $('[data-inquiry-note]'), done = $('[data-inquiry-done]'), fail = $('[data-inquiry-fail]'), send = $('button[type="submit"]', inq);
    let state = '';
    if (api && site) core(inq, '/api/form?site=' + encodeURIComponent(site)).then((r) => (r.ok ? r.json() : null)).then((d) => {
      state = (d && d.ok && d.state) || '';
      if (state === 'on' && note) note.textContent = 'Goes straight to Dani. She’ll write back by email.';
    }).catch(() => {});
    const rows = (f) => [['Name', f.get('name')], ['Email', f.get('email')], ['Occasion', f.get('occasion')], ['Guests', f.get('guests')], ['Dates', f.get('dates')], ['Notes', f.get('notes')]].filter(([, v]) => v);
    const email = (f) => go(mail('Private event: ' + f.get('occasion'), ['Hi Dani!', '', 'I’d like to plan a private event.', '', ...rows(f).filter(([k]) => k !== 'Notes').map(([k, v]) => k + ': ' + v), '', f.get('notes') || ''].join('\n')));
    const post = (f) => core(inq, '/api/form?site=' + encodeURIComponent(site), { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ms: Date.now() - opened, website: f.get('website') || '', page: location.pathname, title: 'private event inquiry', fields: rows(f), files: [] }) })
      .then((r) => r.json().then((d) => { if (!r.ok || !d || !d.ok) throw new Error(r.status); }));
    inq.addEventListener('submit', (e) => {
      e.preventDefault(); const f = new FormData(inq); fail.hidden = true;
      if (state === 'test') post(f).catch(() => {});
      if (state !== 'on') { email(f); return; }
      send.disabled = true; const was = send.innerHTML; send.textContent = 'Sending…';
      post(f).then(() => { inq.hidden = true; if (note) note.hidden = true; done.hidden = false; done.focus(); })
        .catch(() => { fail.hidden = false; send.disabled = false; send.innerHTML = was; });
    });
    const again = $('[data-inquiry-email]');
    if (again) again.addEventListener('click', () => email(new FormData(inq)));
  }

  /* ---------- Home: her Google rating. SW Core reads her listing once a day (GET /api/reviews); with no answer
     the section keeps its typed line and its one link ---------- */
  const rev = $('[data-reviews]');
  const web = (u) => (/^https:\/\//.test(u || '') ? u : '');
  if (rev && rev.dataset.api) core(rev, '/api/reviews?site=' + encodeURIComponent(rev.dataset.site)).then((r) => (r.ok ? r.json() : null)).then((d) => {
    if (!d || !d.ok || !(d.rating > 0) || !(d.count > 0)) return;
    const rating = Math.round(d.rating * 10) / 10, stars = $('[data-reviews-stars]', rev), write = $('[data-reviews-write]', rev);
    stars.style.setProperty('--fill', rating * 20 + '%');
    stars.setAttribute('aria-label', rating.toFixed(1) + ' out of 5 stars');
    $('[data-reviews-rating]', rev).textContent = rating.toFixed(1);
    $('[data-reviews-count]', rev).textContent = 'from ' + d.count.toLocaleString('en-US') + (d.count === 1 ? ' review' : ' reviews') + ' on Google';
    $('[data-reviews-line]', rev).hidden = false;
    $('[data-reviews-typed]', rev).hidden = true;
    if (web(d.url)) $('[data-reviews-read]', rev).href = d.url;
    if (web(d.write)) { write.href = d.write; write.hidden = false; }
  }).catch(() => {});

  /* ---------- mail links inside a preview frame open in a new tab ---------- */
  if (framed) $$('a[href^="mailto:"]').forEach((a) => { a.target = '_blank'; a.rel = 'noopener'; });

  /* ---------- Shop: #kits, #tbar, #pbar open the right tab ---------- */
  // Those are also the ids of the shelf windows at the top (where the shop manager's See it there points), so
  // the browser first jumps to the window; once the page has loaded this moves on down to the open tab.
  const map = { '#kits': 'kit', '#tbar': 'tbar', '#pbar': 'pbar' };
  // The shelf is the picker: the window for the open tab is marked, and stays so when the shop list hands a hidden
  // item's turn to the next one.
  const mark = () => $$('.picks .pick').forEach((a) => {
    const r = document.getElementById('sns-t-' + map[a.getAttribute('href')]);
    if (r && r.checked) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
  });
  const tab = () => { const r = map[location.hash] && document.getElementById('sns-t-' + map[location.hash]); if (r) { r.checked = true; const s = document.getElementById('shop'); if (s) s.scrollIntoView(); } mark(); };
  $$('.picks .pick').forEach((a) => a.addEventListener('click', (e) => {   // a second press of the same window still opens it
    if (a.getAttribute('href') === location.hash) { e.preventDefault(); tab(); }
  }));
  document.addEventListener('change', (e) => { if (e.target.name === 'sns-tab') mark(); });
  tab(); window.addEventListener('hashchange', tab);
  if (document.readyState === 'complete') tab(); else window.addEventListener('load', tab, { once: true });

  /* ---------- A shop list reached by its address (shop#also, workshops#reserve) ---------- */
  // shop.js fills the list in after the page loads, and Also in the shop stays hidden until then, so the browser
  // can't stop at it by itself: once the list is ready, move down to it.
  let listed = null; try { listed = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (e) {}
  if (listed && listed.matches('[data-shop]') && !listed.hasAttribute('data-shop-ready')) {
    const ready = new MutationObserver(() => { if (listed.hasAttribute('data-shop-ready')) { ready.disconnect(); listed.scrollIntoView(); } });
    ready.observe(listed, { attributes: true, attributeFilter: ['data-shop-ready'] });
  }
})();
