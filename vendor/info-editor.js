/*
 * Stray Wolf business info editor: a client's hours, holidays and special days, contact details and social pages.
 * One screen for both sides, laid out the same way: Stray Wolf's admin (inside the client's page) and the client's
 * own portal (a page over the portal). Both show the Google listing first when one is linked, then the hours, then
 * contact and social pages side by side. What is saved here is what the client's website shows (kit/info/info.js
 * reads it from SW Core), within about a minute.
 *
 * Needs kit/info/info.js loaded first (the same hours logic the website uses) and editor.css.
 *
 *   SWInfoEditor.mount(el, opts)   every part, drawn inside el (the admin). Answers {set(info), dirty()}.
 *   SWInfoEditor.open(part, opts)  every part as a page over the portal, scrolled to part ("hours", "contact" or "social").
 *   SWInfoEditor.fill(root, info)  the portal's "On your site now" lists inside root, from the saved info.
 *   SWInfoEditor.demo(info, by)    a stand-in for SW Core that keeps changes in the page: {call}. by = who is
 *                                  changing it, "client" (the portal's try-it mode) or "sw" (the admin's).
 *
 * opts:
 *   info      the record from SW Core (/api/my-info or /api/admin/infos)
 *   mode      "portal" or "admin" (only the admin sets the time zone and links or unlinks the Google listing)
 *   call      function (path, body) -> Promise of SW Core's answer; path is "/save", "/undo", "/google", ...
 *   name      the client's name (the admin's list of changes says who changed what)
 *   title     the hours part's heading, "Hours" unless given (the portal passes its own, like "Shop hours")
 *   fields    which contact lines to show, ["phone", "email", "address", "area"] unless given
 *   socials   the social pages the website has a spot for, by name: ["Instagram", "Etsy"]
 *   read      (admin) true when typed, fields and socials were read from their website (SW Core 2.11, /site)
 *   typed     what is typed into the website today, shown until something is saved in its place:
 *             {hours: [7 days, Sunday first], contact: {phone, ...}, social: {Instagram: "instagram.com/..."}}
 *   zones     (admin) the time zones to pick from, {id: name};  googleKey  (admin) whether Google hours are set up
 *             With a listing linked (info.google in the admin, info.onGoogle in the portal), Fill in from Google asks
 *             SW Core for it ("/google", fresh; a client's ask is answered from a copy up to an hour old) and copies
 *             its phone, address, hours and Maps link into the boxes, marked, to check and save.
 *   live      (admin) false while the client's website isn't hooked up yet, so "Saved" doesn't promise it shows
 *   back      the back link's words, "Overview" unless given
 *   onChange  function (info) after every save or undo;  onClose  function () after the page closes
 */
(function () {
  var I = window.SWInfo;
  var CONTACT = { phone: ["Phone", "tel", "tel"], email: ["Email", "email", "email"], address: ["Address", "text", "street-address"], area: ["Area served", "text", "off"] };
  var LIVE = "Changes you save here go live on your website within a minute.";
  // Social sites known by name: their own logo (a 24 by 24 box, the same ones the portal's "On your site now" list
  // shows) and an example of the address. Any other page gets LINK_LOGO. Logos: Simple Icons (CC0), Google's own "G".
  var BRANDS = {
    facebook: { ph: "facebook.com/yourpage",
      svg: '<circle cx="12" cy="12" r="11" fill="#fff"/><path fill="#0866FF" d="M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z"/>' },
    instagram: { ph: "instagram.com/yourname",
      svg: '<radialGradient id="swi-ig" cx=".3" cy="1.07" r="1.5"><stop offset=".05" stop-color="#fdf497"/><stop offset=".45" stop-color="#fd5949"/><stop offset=".6" stop-color="#d6249f"/><stop offset=".9" stop-color="#285aeb"/></radialGradient><rect width="24" height="24" rx="6" fill="url(#swi-ig)"/><path fill="#fff" transform="translate(4.5 4.5) scale(.625)" d="M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077"/>' },
    linkedin: { ph: "linkedin.com/company/yourname",
      svg: '<rect x="2" y="2" width="20" height="20" fill="#fff"/><path fill="#0A66C2" d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>' },
    google: { name: "Google business", ph: "maps.app.goo.gl/yourplace",
      svg: '<path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>' },
    etsy: { ph: "etsy.com/shop/yourshop",
      svg: '<rect width="24" height="24" rx="6" fill="#F1641E"/><path fill="#fff" transform="translate(6 6) scale(.5)" d="M8.559 2.445c0-.325.033-.52.59-.52h7.465c1.3 0 2.02 1.11 2.54 3.193l.42 1.666h1.27c.23-4.728.43-6.784.43-6.784s-3.196.36-5.09.36H6.635L1.521.196v1.37l1.725.326c1.21.24 1.5.496 1.6 1.606 0 0 .11 3.27.11 8.64 0 5.385-.09 8.61-.09 8.61 0 .973-.39 1.333-1.59 1.573l-1.722.33V24l5.13-.165h8.55c1.935 0 6.39.165 6.39.165.105-1.17.75-6.48.855-7.064h-1.2l-1.284 2.91c-1.005 2.28-2.476 2.445-4.11 2.445h-4.906c-1.63 0-2.415-.64-2.415-2.05V12.8s3.62 0 4.79.096c.912.064 1.463.325 1.76 1.598l.39 1.695h1.41l-.09-4.278.192-4.305h-1.391l-.45 1.89c-.283 1.244-.48 1.47-1.754 1.6-1.666.17-4.815.14-4.815.14V2.45h-.05z"/>' },
    tiktok: { name: "TikTok", ph: "tiktok.com/@yourname",
      svg: '<rect width="24" height="24" rx="6" fill="#000"/><g transform="translate(5.5 5) scale(.58)"><path id="swi-tt" fill="#25F4EE" transform="translate(-.9 -.9)" d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/><use href="#swi-tt" fill="#FE2C55" transform="translate(1.8 1.8)"/><use href="#swi-tt" fill="#fff" transform="translate(.9 .9)"/></g>' },
    youtube: { name: "YouTube", ph: "youtube.com/@yourname",
      svg: '<path fill="#fff" d="M9 8l7 4-7 4z"/><path fill="#FF0000" d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>' },
    pinterest: { ph: "pinterest.com/yourname",
      svg: '<circle cx="12" cy="12" r="11" fill="#fff"/><path fill="#E60023" d="M12.017 0C5.396 0 .029 5.367.029 11.987c0 5.079 3.158 9.417 7.618 11.162-.105-.949-.199-2.403.041-3.439.219-.937 1.406-5.957 1.406-5.957s-.359-.72-.359-1.781c0-1.663.967-2.911 2.168-2.911 1.024 0 1.518.769 1.518 1.688 0 1.029-.653 2.567-.992 3.992-.285 1.193.6 2.165 1.775 2.165 2.128 0 3.768-2.245 3.768-5.487 0-2.861-2.063-4.869-5.008-4.869-3.41 0-5.409 2.562-5.409 5.199 0 1.033.394 2.143.889 2.741.099.12.112.225.085.345-.09.375-.293 1.199-.334 1.363-.053.225-.172.271-.401.165-1.495-.69-2.433-2.878-2.433-4.646 0-3.776 2.748-7.252 7.92-7.252 4.158 0 7.392 2.967 7.392 6.923 0 4.135-2.607 7.462-6.233 7.462-1.214 0-2.354-.629-2.758-1.379l-.749 2.848c-.269 1.045-1.004 2.352-1.498 3.146 1.123.345 2.306.535 3.55.535 6.607 0 11.985-5.365 11.985-11.987C23.97 5.39 18.592.026 11.985.026L12.017 0z"/>' },
    x: { name: "X", ph: "x.com/yourname",
      svg: '<rect width="24" height="24" rx="6" fill="#000"/><path fill="#fff" transform="translate(6 6) scale(.5)" d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z"/>' }
  };
  var LINK_LOGO = '<rect width="24" height="24" rx="6" fill="#ece7df"/><g fill="none" stroke="#5f5a53" stroke-width="2.6" stroke-linecap="round" transform="translate(4 4) scale(.667)">' +
    '<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/></g>';
  function brandOf(name) { var k = String(name || "").toLowerCase().replace(/\s+business$/, "").trim(); return BRANDS[k === "twitter" ? "x" : k] || null; }
  function logo(name) { var b = brandOf(name), s = svg((b ? b.svg : LINK_LOGO)); s.setAttribute("class", "swi-logo"); return s; }

  /* ----- small helpers ----- */
  function h(tag, props, kids) {
    var el = document.createElement(tag), k;
    for (k in props || {}) {
      if (props[k] == null || props[k] === false) continue;
      if (k === "text") el.textContent = props[k];
      else if (k.slice(0, 2) === "on") el.addEventListener(k.slice(2), props[k]);
      else if (k === "checked" || k === "value" || k === "disabled" || k === "hidden" || k === "open") el[k] = props[k];
      else el.setAttribute(k, props[k] === true ? "" : props[k]);
    }
    (kids || []).forEach(function (c) { if (c) el.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return el;
  }
  function copy(v) { return JSON.parse(JSON.stringify(v == null ? null : v)); }
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  function pretty(url) { return String(url || "").replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, ""); }
  function svg(d) { var s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.innerHTML = d; return s; }
  var ICON = {
    back: '<path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
    x: '<path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    plus: '<path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    google: '<path fill="#4285F4" d="M22.5 12.2c0-.8-.1-1.5-.2-2.2H12v4.2h5.9a5 5 0 0 1-2.2 3.3v2.7h3.5c2.1-1.9 3.3-4.7 3.3-8z"/><path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.5-2.7c-1 .7-2.3 1.1-3.8 1.1-2.9 0-5.4-2-6.3-4.6H2.1v2.8A11 11 0 0 0 12 23z"/><path fill="#FBBC05" d="M5.7 14.1a6.6 6.6 0 0 1 0-4.2V7.1H2.1a11 11 0 0 0 0 9.8l3.6-2.8z"/><path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.6l3.1-3.1A11 11 0 0 0 2.1 7.1l3.6 2.8C6.6 7.3 9.1 5.4 12 5.4z"/>'
  };
  // The holidays most businesses close or change hours for, as dates from `today` through the next year.
  function holidays(today) {
    var year = +today.slice(0, 4), list = [];
    var nth = function (y, month, dow, n) {              // the nth (or, n = -1, the last) weekday of a month
      var d = new Date(Date.UTC(y, n < 0 ? month + 1 : month, n < 0 ? 0 : 1)), step = n < 0 ? -1 : 1;
      while (d.getUTCDay() !== dow) d.setUTCDate(d.getUTCDate() + step);
      d.setUTCDate(d.getUTCDate() + (n < 0 ? 0 : (n - 1) * 7));
      return d.toISOString().slice(0, 10);
    };
    [year, year + 1].forEach(function (y) {
      list.push([y + "-01-01", "New Year's Day"], [nth(y, 4, 1, -1), "Memorial Day"], [y + "-07-04", "Independence Day"], [nth(y, 8, 1, 1), "Labor Day"],
        [nth(y, 10, 4, 4), "Thanksgiving"], [y + "-12-24", "Christmas Eve"], [y + "-12-25", "Christmas"], [y + "-12-31", "New Year's Eve"]);
    });
    var until = (year + 1) + today.slice(4);
    return list.filter(function (x) { return x[0] >= today && x[0] < until; }).sort().map(function (x) { return { date: x[0], name: x[1] }; });
  }
  function shortDay(date) { return new Date(date + "T12:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }); }

  /* ----- one editor ----- */
  function Editor(box, o, parts) {
    var mode = o.mode === "admin" ? "admin" : "portal", admin = mode === "admin";
    var info, draft, base, google = null, busy = false, flash = "", problems = {}, leaving = false;
    var gq = null, gFound = null, gBusy = false, gErr = "";    // the admin's search for their Google listing
    var filled = null, lit = {};                          // the last Fill in from Google: what it changed, and those boxes
    var typed = o.typed || {}, fields = o.fields || ["phone", "email", "address", "area"];
    var has = function (p) { return parts.indexOf(p) >= 0; };
    var linked = function () { return admin ? !!info.google : !!info.onGoogle; };

    // What the screen starts from: what is saved, else what is typed into the website, else a plain week.
    function start(next) {
      info = next;
      var week = info.hours || typed.hours || [null, 1, 1, 1, 1, 1, null].map(function (on) { return on ? { open: "09:00", close: "17:00" } : null; });
      var names = (o.socials || []).slice();
      info.social.forEach(function (x) { if (!names.some(function (n) { return n.toLowerCase() === x.name.toLowerCase(); })) names.push(x.name); });
      draft = { tz: info.tz, hours: copy(week), special: copy(info.special), contact: {}, social: names.map(function (name) {
        var kept = info.social.filter(function (x) { return x.name.toLowerCase() === name.toLowerCase(); })[0];
        return { name: name, url: pretty(kept ? kept.url : (typed.social || {})[name]) };
      }) };
      fields.forEach(function (k) { draft.contact[k] = info.contact[k] || (typed.contact || {})[k] || ""; });
      base = copy(draft); problems = {}; filled = null; lit = {};
    }
    // Which parts differ from what the screen started with. A week that was never saved always counts.
    function changed() {
      var out = {};
      if (has("hours") && (!info.hours || !same(draft.hours, base.hours))) out.hours = draft.hours;
      if (has("hours") && !same(sentSpecial(), sentSpecial(base.special))) out.special = sentSpecial();
      if (has("contact") && !same(draft.contact, base.contact)) out.contact = Object.assign({}, info.contact, draft.contact);
      if (has("social") && !same(draft.social, base.social)) out.social = draft.social.filter(function (x) { return x.url.trim(); });
      if (admin && draft.tz !== base.tz) out.tz = draft.tz;
      return out;
    }
    function sentSpecial(list) { return (list || draft.special).map(function (x) { return x.open != null ? { date: x.date, name: x.name, open: x.open, close: x.close } : { date: x.date, name: x.name }; }); }
    function dirty() { return Object.keys(changed()).length > 0; }

    // Checks the draft the way SW Core will, and says what to fix beside each line. true = good to save.
    function check() {
      problems = {};
      var need = "Pick an opening time and a later closing time.";
      if (has("hours")) {
        draft.hours.forEach(function (d, i) { if (d && !(d.open && d.close && d.close > d.open)) problems["d" + i] = need; });
        var seen = {};
        draft.special.forEach(function (x, i) {
          if (!x.date) problems["s" + i] = "Pick the date.";
          else if (seen[x.date]) problems["s" + i] = "That date is already on the list.";
          else if (x.open != null && !(x.open && x.close && x.close > x.open)) problems["s" + i] = need;
          seen[x.date] = true;
        });
      }
      if (has("contact") && draft.contact.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.contact.email.trim())) problems.email = "That email address doesn't look right.";
      if (has("social")) draft.social.forEach(function (x, i) {
        if (x.url.trim() && !/^(https?:\/\/)?[^\s/]+\.[^\s/]+/i.test(x.url.trim())) problems["u" + i] = "That needs a web address, like instagram.com/yourname.";
      });
      return !Object.keys(problems).length;
    }

    /* ----- talking to SW Core ----- */
    function send(path, body, done) {
      if (busy) return; busy = true; flash = ""; draw();
      o.call(path, body).then(function (d) {
        busy = false;
        if (!d || !d.ok) { flash = (d && d.error) || "That didn't save. Check your internet and try again."; draw(); return; }
        done(d);
      }, function () { busy = false; flash = "That didn't save. Check your internet and try again."; draw(); });
    }
    function save() {
      if (!check()) { draw(); var bad = box.querySelector("[aria-invalid=true]"); if (bad) bad.focus(); return; }
      send("/save", changed(), function (d) { start(d.info); flash = "saved"; draw(); if (o.onChange) o.onChange(info); if (leaving) close(); });
    }
    function undo(id) { send("/undo", { id: id }, function (d) { start(d.info); flash = "undone"; draw(); if (o.onChange) o.onChange(info); }); }
    function askGoogle(fresh) {
      if (!linked()) { google = null; return; }
      o.call("/google", fresh ? { fresh: true } : {}).then(function (d) { google = d && d.ok ? d.google : null; drawGoogle(); }, function () {});
    }
    // Google's phone, address, hours and Maps link into the boxes, only where they really differ (a phone
    // number written another way, or "Ave." for "Ave", is the same). Nothing is saved: the boxes it changed are
    // marked, the save bar says what changed, and Put back undoes it. Google itself is only read.
    function fillFromGoogle() {
      if (busy) return; busy = "google"; flash = ""; draw(); focusOn("gfill");
      var fail = function (why) { busy = false; flash = why; draw(); focusOn("gfill"); };
      o.call("/google", { fresh: true }).then(function (d) {
        if (!d || !d.ok) return fail((d && d.error) || "Google couldn't be reached. Check your internet and try again.");
        if (d.problem) return fail(d.problem);
        if (!d.google) return fail(admin ? "Google gave nothing back for this listing. Try Unlink, then Find on Google again." : "Google didn't answer just now. Try again in a little while.");
        busy = false; google = d.google;
        var before = copy(draft), got = [], odd = [], n = 0;
        var plain = function (v) { return String(v || "").toLowerCase().replace(/[^a-z0-9]/g, ""); };
        var digits = function (v) { return String(v || "").replace(/\D/g, "").replace(/^1(?=\d{10}$)/, ""); };
        lit = {};
        if (fields.indexOf("phone") >= 0 && google.phone && digits(google.phone) !== digits(draft.contact.phone)) { draft.contact.phone = google.phone; lit.phone = true; got.push("phone"); }
        if (fields.indexOf("address") >= 0 && google.address && plain(google.address) !== plain(draft.contact.address)) { draft.contact.address = google.address; lit.address = true; got.push("address"); }
        if (google.days) I.WEEK.forEach(function (day) {
          var g = google.days[day];
          if (g && g.text) { odd.push(I.DAY[day] + " (" + g.text + ")"); return; }
          var want = g ? { open: g.open, close: g.close } : null;
          if (!same(want, draft.hours[day])) { draft.hours[day] = want; lit["d" + day] = true; n++; }
        });
        if (n) got.push(n === 1 ? "hours for 1 day" : n === 7 ? "the hours for every day" : "hours for " + n + " days");
        // The Maps link goes in an empty Google line only (a link typed there already opens the same listing), and only
        // when their website has a spot for it.
        var row = draft.social.filter(function (x) { return x.name.toLowerCase() === "google"; })[0];
        if (google.maps && row && !row.url.trim()) {
          row.url = pretty(google.maps); lit["u" + draft.social.indexOf(row)] = true; got.push("Google link");
        }
        filled = { got: got, odd: odd, before: before };
        draw(); flash = "google"; var bar = box.querySelector(".swi-save"); if (bar) bar.replaceWith(saveBar());
        focusOn(got.length ? "putback" : "gfill");
      }, function () { fail("Google couldn't be reached. Check your internet and try again."); });
    }
    function putBack() { draft = filled.before; filled = null; lit = {}; redraw("gfill"); }
    function focusOn(k) { var el = box.querySelector('[data-k="' + k + '"]'); if (el) el.focus(); }
    function words(list) { return list.length < 2 ? list.join("") : list.slice(0, -1).join(", ") + " and " + list[list.length - 1]; }

    /* ----- drawing ----- */
    function timeBox(value, label, key, bad, on) {
      return h("input", { class: "swi-t", type: "time", value: value || "", "aria-label": label, "data-k": key, "aria-invalid": bad ? "true" : null, "aria-describedby": bad ? key.replace(/[oc]$/, "e") : null,
        oninput: function () { on(this.value); touched(); } });
    }
    function toggle(on, label, key, change) {
      return h("label", { class: "swi-sw" }, [
        h("input", { type: "checkbox", role: "switch", checked: on, "aria-label": label, "data-k": key, onchange: function () { change(this.checked); redraw(); } }),
        h("span", { text: on ? "Open" : "Closed" })]);
    }
    function weekCard() {
      var today = I.now(draft.tz).day, first = I.WEEK.filter(function (d) { return draft.hours[d]; })[0];
      var rows = I.WEEK.map(function (d) {
        var day = draft.hours[d], name = I.DAY[d], bad = problems["d" + d];
        return h("div", { class: "swi-row" + (d === today ? " today" : "") + (lit["d" + d] ? " lit" : "") }, [
          h("span", { class: "swi-day" }, [name, d === today ? h("small", { text: "Today" }) : null]),
          toggle(!!day, name + ", open", "d" + d + "s", function (on) {
            // A day switched on starts with the hours of the open day before it, so a week is quick to fill in.
            var near = I.WEEK.slice(0, I.WEEK.indexOf(d)).reverse().concat(I.WEEK).map(function (n) { return draft.hours[n]; }).filter(Boolean)[0];
            draft.hours[d] = on ? copy(near || { open: "09:00", close: "17:00" }) : null;
          }),
          day ? h("div", { class: "swi-times" }, [
            timeBox(day.open, name + " opens", "d" + d + "o", bad, function (v) { day.open = v; }), h("span", { class: "swi-to", text: "to" }),
            timeBox(day.close, name + " closes", "d" + d + "c", bad, function (v) { day.close = v; })])
            : h("div", { class: "swi-times swi-closed", text: "Closed all day" }),
          bad ? h("p", { class: "swi-err", id: "d" + d + "e", role: "alert", text: bad }) : null]);
      });
      return h("section", { class: "swi-card", "aria-labelledby": "swi-wk" }, [
        h("div", { class: "swi-head" }, [
          h("div", {}, [h("h2", { id: "swi-wk", text: "Every week" }), h("p", { class: "swi-hint", text: info.hours ? "Switch a day off to show it as closed." : typed.hours ? "As typed into " + (admin ? "their" : "your") + " website. Save to keep it here." : "Not saved yet. Check each day, then save." })]),
          first != null ? h("button", { class: "swi-link", type: "button", "data-k": "copy", title: "Give every day the same hours as " + I.DAY[first],
            onclick: function () { draft.hours = draft.hours.map(function () { return copy(draft.hours[first]); }); redraw(); }, text: "Copy " + I.DAY[first] + " to all days" }) : null]),
        h("div", {}, rows)]);
    }
    function specialCard() {
      var today = I.now(draft.tz).date, taken = {};
      draft.special.forEach(function (x) { taken[x.date] = true; });
      var rows = draft.special.map(function (x, i) {
        var open = x.open != null, bad = problems["s" + i], label = x.name || (x.date ? I.dateWords(x.date) : "This day");
        var what = x.fresh
          ? h("div", { class: "swi-new" }, [
              h("input", { class: "swi-in", type: "date", min: today, value: x.date, "aria-label": "Date", "data-k": "s" + i + "d", "aria-invalid": bad && !open ? "true" : null, oninput: function () { x.date = this.value; touched(); } }),
              h("input", { class: "swi-in", type: "text", maxlength: 60, value: x.name, placeholder: "What's the day? (optional)", "aria-label": "Name of the day", "data-k": "s" + i + "n", oninput: function () { x.name = this.value; touched(); } })])
          : h("div", { class: "swi-what" }, [h("b", { text: I.dateWords(x.date) }), x.name ? h("small", { text: x.name }) : null]);
        return h("div", { class: "swi-sp" }, [
          what,
          toggle(open, label + ", open", "s" + i + "s", function (on) { if (on) { x.open = "09:00"; x.close = "17:00"; } else { delete x.open; delete x.close; } }),
          h("button", { class: "swi-x", type: "button", "aria-label": "Remove " + label, title: "Remove " + label, "data-k": "s" + i + "x", onclick: function () { draft.special.splice(i, 1); redraw("add"); } }, [svg(ICON.x)]),
          open ? h("div", { class: "swi-times" }, [
            timeBox(x.open, label + " opens", "s" + i + "o", bad, function (v) { x.open = v; }), h("span", { class: "swi-to", text: "to" }),
            timeBox(x.close, label + " closes", "s" + i + "c", bad, function (v) { x.close = v; })]) : null,
          bad ? h("p", { class: "swi-err", id: "s" + i + "e", role: "alert", text: bad }) : null]);
      });
      // The next three holidays not added yet, one row each: the date, the name, and Add.
      var quick = holidays(today).filter(function (x) { return !taken[x.date]; }).slice(0, 3).map(function (x) {
        return h("li", {}, [h("button", { class: "swi-sug", type: "button", title: "Add " + x.name + " as closed. You can give it hours after.",
          onclick: function () { draft.special.push({ date: x.date, name: x.name }); sortSpecial(); redraw("add"); } },
          [h("span", { class: "swi-sug-d", text: shortDay(x.date) }), h("span", { class: "swi-sug-n", text: x.name }), h("span", { class: "swi-sug-a" }, [svg(ICON.plus), "Add"])])]);
      });
      return h("section", { class: "swi-card", "aria-labelledby": "swi-sp" }, [
        cardHead("swi-sp", "Holidays and special days", "These days replace the usual hours, then drop off on their own."),
        h("div", {}, rows),
        h("div", { class: "swi-add" }, [
          quick.length ? h("p", { class: "swi-add-k", id: "swi-sug", text: "Coming up" }) : null,
          quick.length ? h("ul", { class: "swi-sugs", "aria-labelledby": "swi-sug" }, quick) : null,
          h("div", { class: "swi-add-f" }, [h("button", { class: "swi-link swi-more", type: "button", "data-k": "add", title: "Pick any date: a holiday, a short day or a closing",
            onclick: function () { draft.special.push({ date: "", name: "", fresh: true }); redraw("s" + (draft.special.length - 1) + "d"); } }, [svg(ICON.plus), "Add another day"]),
            h("span", { class: "swi-hint", text: "A day you add starts as closed." })])])]);
    }
    function sortSpecial() { draft.special.sort(function (a, z) { return (a.date || "9") < (z.date || "9") ? -1 : 1; }); }
    // Contact info and social pages: one row per line their website has, like the portal's "On your site now" list.
    // Each row's box looks like plain text until pointed at; an empty one says "Not on ... website".
    function cardHead(id, title, sub) {
      return h("div", { class: "swi-head" }, [h("div", {}, [h("h2", { id: id, text: title }), sub ? h("p", { class: "swi-hint", text: sub }) : null])]);
    }
    function cell(key, value, attrs, on, tip) {
      var bad = problems[key];
      return h("span", { class: "swi-cellw" }, [
        h("input", Object.assign({ class: "swi-cell" + (lit[key] ? " lit" : ""), id: "swi-" + key, value: value, "data-k": key, "aria-invalid": bad ? "true" : null, "aria-describedby": bad ? "swi-" + key + "-e" : null,
          placeholder: "Not on " + (admin ? "their" : "your") + " website", title: tip,
          oninput: function () { on(this.value); touched(); } }, attrs))]);
    }
    function row(label, key, kids) {
      var bad = problems[key];
      return h("div", { class: "swi-tr" + (lit[key] ? " lit" : "") }, [h("label", { for: "swi-" + key }, label)].concat(kids, bad ? h("p", { class: "swi-err", id: "swi-" + key + "-e", role: "alert", text: bad }) : null));
    }
    var tick = '<path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>';
    function contactCard() {
      return h("section", { class: "swi-card", "aria-labelledby": "swi-ct" }, [
        cardHead("swi-ct", "Contact info", admin ? (o.read === false ? "Their website couldn't be read, so these lines start empty." : "What their website shows.") : "What your website shows."),
        h("div", { class: "swi-table" }, fields.map(function (k) {
          var c = CONTACT[k];
          return row([c[0]], k, [cell(k, draft.contact[k], { type: c[1], autocomplete: c[2], maxlength: k === "address" ? 200 : 120 }, function (v) { draft.contact[k] = v; },
            "The " + c[0].toLowerCase() + " " + (admin ? "their" : "your") + " website shows. Click to change it.")]);
        }))]);
    }
    function socialCard() {
      return h("section", { class: "swi-card", "aria-labelledby": "swi-so" }, [
        cardHead("swi-so", "Social pages", "The pages " + (admin ? "their" : "your") + " website has a spot for."),
        h("div", { class: "swi-table soc" }, draft.social.map(function (x, i) {
          var b = brandOf(x.name);
          return row([logo(x.name), h("span", { text: x.name })], "u" + i, [svg(tick), cell("u" + i, x.url, { type: "text", inputmode: "url", autocapitalize: "off", autocomplete: "off", spellcheck: "false", maxlength: 300 },
            function (v) { x.url = v; }, "The link to " + (admin ? "their " : "your ") + x.name + " page. Paste it here, like " + (b ? b.ph : "yourpage.com") + ".")]);
        }))]);
    }
    // Admin only: the clock the website uses for "Open now", beside the Hours heading.
    function zonePick() {
      return h("label", { class: "swi-tz", title: "The clock their website uses to say Open now" }, [h("span", { text: "Time zone" }),
        h("select", { class: "swi-in", "data-k": "tz", onchange: function () { draft.tz = this.value; redraw(); } },
          Object.keys(o.zones || {}).map(function (id) { var op = h("option", { value: id, text: o.zones[id] }); op.selected = id === draft.tz; return op; }))]);
    }
    // Their Google listing, first on the page, as it can fill in everything below. Google is only read. The admin
    // links and unlinks it; the portal shows it only once Stray Wolf has linked one, with the same Fill in from Google.
    function googleCard() {
      if (!admin) return linked() ? listingCard({ name: google && google.name || "Your Google listing", address: google && google.address || "" }) : null;
      if (!o.googleKey) return null;
      return info.google ? listingCard(info.google) : findCard();
    }
    // Not linked yet: a search box that starts with their name and town and asks Google at once, so the right listing is
    // usually first on the list. A link pasted from Google (Share on their listing) works too. Each match shows its kind
    // of business, rating and a link to see it on Google, and the one at the address their website gives is marked.
    function findCard() {
      if (gq === null) { gq = [o.name, town(info.contact.address || (typed.contact || {}).address)].filter(Boolean).join(", "); if (gq.length >= 3) { gBusy = true; Promise.resolve().then(function () { gBusy = false; findOnGoogle(); }); } }
      var q = h("input", { class: "swi-in", id: "swi-gq", type: "search", value: gq, enterkeyhint: "search", autocomplete: "off", "data-k": "gq",
        placeholder: "Business name and town, or their Google link", "aria-label": "Business name and town, or a link to their Google listing", "aria-describedby": "swi-gq-tip",
        title: "Type their name and town, like TVIS Construction, Hixson. Or open their listing on Google, press Share, copy the link and paste it here.",
        oninput: function () { gq = this.value; }, onkeydown: function (e) { if (e.key === "Enter") { e.preventDefault(); findOnGoogle(); } } });
      var list = null;
      if (gFound) {
        var home = street(info.contact.address || (typed.contact || {}).address);
        var rows = gFound.places.map(function (p) { return { p: p, here: !!home && street(p.address) === home }; });
        rows.sort(function (a, b) { return b.here - a.here; });
        list = rows.length ? h("ul", { class: "swi-found", "aria-label": "Matches on Google" }, rows.map(function (r) { return foundRow(r.p, r.here); }))
          : h("p", { class: "swi-none", role: "status", text: "Google found nothing for “" + gFound.q + "”. Try fewer words or add the town, or paste the link to their listing." });
      }
      return h("section", { class: "swi-card swi-g swi-gfind", "aria-label": "Google listing", "aria-busy": gBusy ? "true" : null }, [
        h("div", { class: "swi-g-id" }, [svg(ICON.google), h("div", {}, [h("b", { text: "Link their Google listing" }), h("small", { text: "To fill this page in from Google and show their Google rating. Nothing is changed on Google." })])]),
        h("div", { class: "swi-find" }, [q, h("button", { class: "swi-btn quiet", type: "button", "data-k": "gfind", disabled: gBusy, text: gBusy ? "Searching…" : "Search Google",
          title: "Look for this business on Google", onclick: findOnGoogle })]),
        gFound && !gFound.places.length && !gErr ? h("span", { id: "swi-gq-tip", hidden: true }) : h("p", { class: "swi-tip", id: "swi-gq-tip" }, gErr ? [h("span", { class: "swi-err", role: "alert", text: gErr })]
          : [gFound && gFound.places.length ? (gFound.by === "link" ? "From the link you pasted. " : gFound.places.length === 1 ? "1 match. " : gFound.places.length + " matches. ") : "",
            gFound ? "Not the right one? Add the street, or paste the link from Share on their Google listing." : "Their name and town, or the link from Share on their Google listing."]),
        list]);
    }
    function foundRow(p, here) {
      var facts = [p.kind ? h("span", { text: p.kind }) : null,
        typeof p.rating === "number" ? h("span", { class: "swi-rate" }, [h("span", { class: "swi-star", "aria-hidden": "true", text: "★" }), p.rating.toFixed(1) + " (" + p.count + (p.count === 1 ? " review)" : " reviews)")])
          : h("span", { text: "No reviews yet" }),
        p.maps ? h("a", { href: p.maps, target: "_blank", rel: "noopener", text: "See on Google", title: "Open this listing on Google Maps in a new tab, to be sure it's theirs" }) : null].filter(Boolean);
      return h("li", { class: here ? "here" : null }, [
        h("div", { class: "swi-fd" }, [h("b", { text: p.name }), h("small", { text: p.address }),
          here ? h("span", { class: "swi-tag", title: "The address on this listing is the one their website gives", text: "Same address as their website" }) : null,
          h("p", { class: "swi-lk-more" }, facts)]),
        h("button", { class: "swi-btn " + (here ? "sm" : "quiet sm"), type: "button", text: "Link this one", disabled: !!busy,
          title: "Link " + p.name + " at " + p.address + ". You can unlink it later.",
          onclick: function () { send("/google-link", { placeId: p.id, name: p.name, address: p.address }, function (d) { info.google = d.info.google; google = d.google; gFound = null; draw(); }); } })]);
    }
    // Asks SW Core to search Google for what is in the box; the box keeps what was typed.
    function findOnGoogle() {
      var q = String(gq || "").trim();
      if (gBusy) return;
      if (q.length < 3) { gErr = "Type the business name and town, or paste the link to their Google listing."; return draw(); }
      gBusy = true; gErr = ""; draw();
      var keep = document.activeElement && document.activeElement.getAttribute("data-k");
      o.call("/google-find", { q: q }).then(function (d) {
        gBusy = false;
        if (d && d.ok) gFound = { q: q, places: d.places || [], by: d.by }; else { gFound = null; gErr = (d && d.error) || "Google didn't answer just now. Try again in a minute."; }
        draw(); var el = keep && box.querySelector('[data-k="' + keep + '"]'); if (el) el.focus();
      }, function () { gBusy = false; gErr = "That didn't reach SW Core. Check your internet and try again."; draw(); });
    }
    // "1329 Gadd Rd, Hixson, TN 37343" -> "Hixson, TN" (the town, to search with), and -> "1329 gadd" (to match a listing by).
    function town(a) { var p = String(a || "").split(",").map(function (x) { return x.trim(); }).filter(Boolean); return p.length > 1 ? p.slice(1).join(", ").replace(/\s*\d{5}(-\d{4})?$/, "").replace(/,\s*(USA|United States)$/i, "") : ""; }
    function street(a) { var m = String(a || "").toLowerCase().match(/^\s*(\d+[a-z]?)\s+([a-z0-9]+)/); return m ? m[1] + " " + m[2] : ""; }
    // A linked listing: its name, address, rating and Maps link, and Fill in from Google (and Unlink in the admin).
    function listingCard(g) {
      return h("section", { class: "swi-card swi-g", "aria-label": "Google listing" }, [
        h("div", { class: "swi-g-id" }, [svg(ICON.google), h("div", {}, [h("b", { "data-gname": true, text: g.name }), h("small", { "data-gaddr": true, text: String(g.address || "").replace(/,\s*(USA|United States)$/, "") }), h("p", { class: "swi-lk-more", "data-glk": true })])]),
        h("div", { class: "swi-lk-acts" }, [
          h("button", { class: "swi-btn quiet", type: "button", "data-k": "gfill", disabled: !!busy, title: "Put Google's phone, address, hours and listing link in the boxes below, marked, to check before you save. Nothing is changed on Google.",
            onclick: fillFromGoogle }, [svg(ICON.google), h("span", { text: busy === "google" ? "Asking Google…" : "Fill in from Google" })]),
          admin ? h("button", { class: "swi-link", type: "button", "data-k": "gunlink", text: "Unlink", title: "Stop using this listing for Fill in from Google and the Google rating", disabled: !!busy,
            onclick: function () { send("/google-link", { placeId: "" }, function () { delete info.google; google = null; gFound = null; gq = null; draw(); }); } }) : null])]);
    }
    // The rating and Maps link inside the Google card, once Google has answered (in the portal, its name and address too).
    function drawGoogle() {
      var more = box.querySelector("[data-glk]"), name = box.querySelector("[data-gname]"), addr = box.querySelector("[data-gaddr]");
      if (!admin && google && name) { name.textContent = google.name || name.textContent; addr.textContent = String(google.address || "").replace(/,\s*(USA|United States)$/, ""); }
      if (more) more.replaceChildren.apply(more, !google ? [] : [
        typeof google.rating === "number" ? h("span", { class: "swi-rate" }, [h("span", { class: "swi-star", "aria-hidden": "true", text: "★" }),
          google.rating.toFixed(1) + " from " + google.count + (google.count === 1 ? " review" : " reviews")]) : h("span", { text: "No Google reviews yet" }),
        google.maps ? h("a", { href: google.maps, target: "_blank", rel: "noopener", text: "Open on Google" }) : null].filter(Boolean));
    }
    function changesList() {
      if (!info.history.length) return null;
      var who = function (by) { return admin ? (by === "sw" ? "Stray Wolf" : o.name || "The client") : by === "client" ? "You" : "Stray Wolf"; };
      return h("details", { class: "swi-changes" }, [h("summary", { text: "Recent changes" }), h("ul", {}, info.history.slice(0, 8).map(function (c) {
        return h("li", {}, [
          h("span", {}, [h("b", { text: c.what }), h("small", { text: who(c.by) + " · " + new Date(c.at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) })]),
          h("button", { class: "swi-link", type: "button", text: "Undo", title: "Put everything back to how it was just before this change", disabled: busy, onclick: function () { undo(c.id); } })]);
      }))]);
    }
    function saveBar() {
      var d = dirty(), said;
      if (leaving && d) said = h("span", { class: "swi-note warn", role: "status", text: "You have changes that aren't saved." });
      else if (flash === "saved" || flash === "undone") said = h("span", { class: "swi-note ok", role: "status" }, [(flash === "saved" ? "Saved. " : "Put back. ") + (!admin ? "Your website shows it within a minute. " : o.live === false ? "" : "Their website shows it within a minute. "),
        flash === "saved" && info.history[0] ? h("button", { class: "swi-link", type: "button", text: "Undo", "data-k": "undo", onclick: function () { undo(info.history[0].id); } }) : null]);
      else if (flash === "google" && filled) said = h("span", { class: "swi-note ok", role: "status" }, [
        filled.got.length ? "From Google: " + words(filled.got) + ". The marked boxes changed. Check them, then Save. " : "Everything already matches Google. ",
        filled.odd.length ? "Left as they were: " + words(filled.odd) + ", which these boxes can't hold. " : "",
        filled.got.length ? h("button", { class: "swi-link", type: "button", text: "Put back", "data-k": "putback", title: "Put the boxes back as they were before Fill in from Google", onclick: putBack }) : null]);
      else if (flash) said = h("span", { class: "swi-note bad", role: "alert", text: flash });
      else said = h("span", { class: "swi-note", text: d ? "Nothing changes until you save. You can undo it after." : "No changes to save." });
      return h("div", { class: "swi-save" }, [
        h("button", { class: "swi-btn", type: "button", "data-k": "save", disabled: !!busy || !d, text: busy && busy !== "google" ? "Saving…" : "Save", onclick: save }),
        leaving && d ? h("button", { class: "swi-btn quiet", type: "button", "data-k": "leave", text: "Leave without saving", onclick: function () { start(info); close(); } }) : null,
        said]);
    }
    function draw() {
      var kids = [];
      if (has("hours")) {
        var s = info.hours ? I.status(info) : null;
        kids.push(googleCard(), h("div", { class: "swi-parthead" }, [h("h2", { class: "swi-part", text: o.title || "Hours" }), admin ? zonePick() : null]));
        if (s) kids.push(h("p", { class: "swi-pill " + (s.open ? "open" : "shut") }, [h("i"), (admin ? "Their" : "Your") + " website says: " + s.short]));
        kids.push(h("div", { class: "swi-cols" }, [weekCard(), specialCard()]));
      }
      if (has("contact") || has("social")) kids.push(h("h2", { class: "swi-part", text: "Contact and social pages" }),
        h("div", { class: "swi-cols even" }, [has("contact") ? contactCard() : null, has("social") ? socialCard() : null]));
      kids.push(saveBar(), changesList());
      box.replaceChildren.apply(box, kids.filter(Boolean));
      drawGoogle();
    }
    // Redraws and puts the keyboard back where it was (or on `to`), so a switch or a chip never loses its place.
    function redraw(to) {
      var at = to || (document.activeElement && document.activeElement.getAttribute("data-k"));
      flash = ""; problems = {}; draw();
      var el = at && box.querySelector('[data-k="' + at + '"]'); if (el) el.focus();
    }
    // A typed change: no redraw (the keyboard stays in the box), only the save bar and the Google line follow.
    function touched() {
      flash = "";
      var bar = box.querySelector(".swi-save"); if (bar) bar.replaceWith(saveBar());
    }
    var close = function () {};
    start(o.info); draw(); askGoogle();
    return { set: function (next) { start(next); draw(); askGoogle(); }, dirty: dirty,
      leave: function (done) { close = done; if (!dirty()) return done(); leaving = true; draw(); var b = box.querySelector('[data-k="save"]'); if (b) b.focus(); } };
  }

  /* ----- the admin: every part, inside a box on the client's page ----- */
  function mount(el, o) {
    el.classList.add("swi", o.mode === "admin" ? "admin" : "portal");
    return Editor(el, o, ["hours", "contact", "social"]);
  }

  /* ----- the portal: every part as a page over the portal, scrolled to the part they opened ----- */
  var page = null;
  function open(part, o) {
    if (page) return;
    var from = document.activeElement, body = h("div", { class: "swi-body" });
    var back = h("button", { class: "swi-back", type: "button", onclick: function () { ed.leave(shut); } }, [svg(ICON.back), h("span", { text: o.back || "Overview" })]);
    var el = h("div", { class: "swi swi-page portal", role: "dialog", "aria-modal": "true", "aria-labelledby": "swi-title" }, [
      h("div", { class: "swi-wrap" }, [back, h("h1", { id: "swi-title", text: "Business info" }), h("p", { class: "swi-sub", text: LIVE }), body])]);
    // Everything behind the page is out of reach while it is open (keyboard and screen readers too).
    var behind = Array.prototype.filter.call(document.body.children, function (x) { return !x.inert; });
    behind.forEach(function (x) { x.inert = true; });
    document.body.appendChild(el); document.documentElement.classList.add("swi-on");
    var ed = Editor(body, o, ["hours", "contact", "social"]);
    function shut() {
      behind.forEach(function (x) { x.inert = false; });
      el.remove(); document.documentElement.classList.remove("swi-on"); page = null;
      document.removeEventListener("keydown", onKey); window.removeEventListener("popstate", onPop);
      // The address goes back to the portal's own: the step this page added to the browser's Back is taken away again.
      if (history.state && history.state.swi === part) history.back();
      if (from && from.focus) from.focus();
      if (o.onClose) o.onClose();
    }
    function onKey(e) { if (e.key === "Escape") ed.leave(shut); }
    // The browser's Back closes the page too; with unsaved changes it stays and asks at the Save button.
    function onPop() { if (!ed.dirty()) return shut(); try { history.pushState({ swi: part }, "", "#" + part); } catch (e) {} ed.leave(shut); }
    document.addEventListener("keydown", onKey); window.addEventListener("popstate", onPop);
    try { history.pushState({ swi: part }, "", "#" + part); } catch (e) {}
    page = el; el.scrollTop = 0; back.focus({ preventScroll: true });
    var to = part === "contact" ? "swi-ct" : part === "social" ? "swi-so" : "";
    if (to) { var at = body.querySelector("#" + to); if (at) el.scrollTop = Math.max(0, at.closest(".swi-cols").getBoundingClientRect().top - 70); }
  }

  /* ----- the portal's "On your site now" lists ----- */
  // Inside each box marked data-info ("hours", "contact", "social"): its <dl class="facts"> rows or its
  // <ul class="soc"> lines are brought in step with what is saved, so the box never shows old facts.
  function fill(root, info) {
    var row = function (k, v) { return h("div", {}, [h("dt", { text: k }), h("dd", { text: v })]); };
    var hours = root.querySelector('[data-info="hours"] dl.facts');
    if (hours && info.hours) hours.replaceChildren.apply(hours, I.groups(info.hours).map(function (g) { return row(g.label, g.time); })
      .concat(I.specialLines(info, I.now(info.tz).date, 60).map(function (line) { return row("Special day", line); })));
    var facts = root.querySelector('[data-info="contact"] dl.facts');
    if (facts) Object.keys(CONTACT).forEach(function (k) {
      if (!info.contact[k]) return;
      var at = Array.prototype.filter.call(facts.children, function (d) { var dt = d.querySelector("dt"); return dt && dt.textContent.trim().toLowerCase() === CONTACT[k][0].toLowerCase().split(" ")[0]; })[0];
      if (at) { var dd = at.querySelector("dd"); dd.textContent = info.contact[k]; dd.classList.remove("miss"); } else facts.appendChild(row(CONTACT[k][0].split(" ")[0], info.contact[k]));
    });
    var soc = root.querySelector('[data-info="social"] ul.soc');
    if (soc) info.social.forEach(function (x) {
      Array.prototype.forEach.call(soc.children, function (li) {
        var name = li.firstElementChild, state = li.lastElementChild;
        if (!name || name === state || name.textContent.trim().toLowerCase() !== x.name.toLowerCase()) return;
        state.className = "on"; state.replaceChildren(h("span", { class: "url", text: pretty(x.url) }));
      });
    });
  }

  /* ----- demo: SW Core's part, kept in the page (the try-it mode of the portal and of the admin) ----- */
  function demo(info, by) {
    var kept = copy(info), snaps = {}, n = 0;
    return { call: function (path, d) {
      if (path === "/google") return Promise.resolve({ ok: true, google: null });
      var id = "demo" + (++n), before = copy(kept), what = "Changed your info";
      if (path === "/save") {
        ["tz", "hours", "special", "contact", "social"].forEach(function (k) { if (d[k] !== undefined) kept[k] = copy(d[k]); });
        kept.social = kept.social.map(function (x) { return { name: x.name, url: /^https?:/i.test(x.url) ? x.url : "https://" + x.url }; });
        what = d.hours ? "Changed the hours" : d.special ? "Changed the special days" : d.contact ? "Changed the contact info" : d.social ? "Changed the social pages" : "Changed the time zone";
      } else if (path === "/undo") { if (!snaps[d.id]) return Promise.resolve({ ok: false, error: "That change isn't on the list any more." }); var old = snaps[d.id]; old.history = kept.history; kept = old; what = "Undid a change"; }
      else return Promise.resolve({ ok: false, error: "Not found." });
      snaps[id] = before;
      kept.history = [{ id: id, at: new Date().toISOString(), by: by || "client", what: what }].concat(kept.history).slice(0, 30);
      return Promise.resolve({ ok: true, info: copy(kept) });
    } };
  }

  window.SWInfoEditor = { mount: mount, open: open, fill: fill, demo: demo };
})();
