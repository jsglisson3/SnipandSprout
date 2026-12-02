/*!
 * site-notes.js  ·  Stray Wolf Technology  ·  v4
 *
 * This file is small on purpose: on a visitor's page it is only the hidden door. It loads site-notes-app.js (next to
 * it) when the portal is needed: on the client's own page (data-hub), in Edit mode, and for "Show me on the site".
 *
 * Lets a client mark up their own site for Stray Wolf: tap "Add a note", tap the
 * part of the page they mean, say what they want, add photos, send.
 * Normal visitors never see any of it. The site itself never changes.
 *
 * On every page of the client's site:
 *   <script src="/js/site-notes.js" data-site="cedar-street"
 *           data-api="https://straywolftech.com/core" defer></script>
 *
 * On the client's own page (/portal/index.html: login + their boxes + the
 * Edit mode button) the same tag plus:
 *           data-hub
 * That page is the only way in. Its Edit mode button (any element with
 * data-edit-mode="/") opens the live site with Edit mode on. "Exit edit mode"
 * brings them back to their page.
 *
 * Options:
 *   data-site       the client's short name (must match the admin page)
 *   data-api        the service address (SW Core: https://straywolftech.com/core), or "demo" to try it with no service
 *   data-api-backup the address to try when data-api doesn't answer as SW Core. For https://straywolftech.com/core it
 *                   is https://site-notes.jsglisson.workers.dev unless this says otherwise.
 *                   (demo password: wolf). Left out, the login says the page isn't set up.
 *   data-to         who the notes go to (default: Stray Wolf)
 *   data-hub        this page is the client's own page (and the password page)
 *   data-login-url  where that page lives (default: /portal/)
 *   data-door       the hidden way in (default: the "Powered by Stray Wolf" badge).
 *                   Press and hold it for a little over a second (a press just beside
 *                   it counts, and a finger may drift a little): a soft moonlight grows from it
 *                   (the wolf's eyes glow), washes over the screen, and the client's
 *                   page comes up out of it. A normal tap works as usual. Any CSS
 *                   selector works, several too (".swt-badge, .moon-door"); inside
 *                   it, an element marked data-door-center is where the light starts.
 *                   data-door="none" turns it off.
 *   data-door-logo  the site's own logo as one more door (".hdr-logo, .ftr-logo"). The same
 *                   hold opens the client's page and a normal tap still goes home. A logo is
 *                   big, so the press must be on it (no near miss), and a swipe that starts
 *                   on it still scrolls the page.
 *   data-name       the business name ("Welcome, TVIS Construction")
 *   data-logo       their logo picture, shown big on the login box
 *   data-caption-example  a photo caption that fits this client ("the new shed pad"), shown as
 *                   the example under the first photo of a note. Empty = no example.
 * On the client's page:
 *   data-edit-mode="/"      on a button or card: opens the site in Edit mode
 *   data-edit-mode="soon"   the mockup isn't ready yet (says so when tapped)
 *   data-note-box           a box that opens a note with one tap: a small box over the dimmed page, with Cancel
 *                   left of the one main button
 *     data-area / data-note-ask / data-note-hint   its name, question, example
 *     data-note-title="Send a new logo"             the box's heading, when the name alone isn't one
 *     data-note-fields="Facebook|Instagram"         one line to fill in for each
 *     data-note-now="Phone=423-555-0100|Email=..."  what's on the site now: those lines show the
 *                   current value with a Change button, so they only type what's new
 *     A fields list naming social sites (Instagram, Etsy, Google...) shows each with its own logo.
 *   data-brand="instagram"  on any element (a row of "On your site now"): puts that site's logo before
 *                   its words (Facebook, Instagram, LinkedIn, Google, Etsy, TikTok, YouTube, Pinterest, X;
 *                   any other name gets a plain link logo)
 * "Show me on the site": a page opened with #sw-find={...} (the admin builds it from a note's
 *   sel/path/fx/fy/snip) scrolls to that spot and rings it. Each note sends url, sel, path,
 *   fx, fy, py (how far down the page, 0 to 1), snip (its words) and vw (screen width), plus
 *   shot: a small picture of the spot (uploaded like a photo; needs html2canvas.min.js next
 *   to this file, or data-shot-lib="its address"; data-shot-lib="none" = no pictures).
 *   data-booking-url  on any element of their page: a booking page (like a Google Calendar appointment
 *                   schedule). Set = a Let's talk button in the header opens that page; empty = no button.
 *   data-alert-key  optional Web3Forms key: emails a heads-up when notes arrive
 * The pages of their portal (their own page only): each <section id="shop" data-page="Shop"> on their page is one
 *   page of the portal, and the first is Home. One shows at a time and the address says which (/portal/#shop), so
 *   Back, Forward and a saved link work; a link to something on a page (#hours) opens the page holding it. This
 *   script draws the links in <nav data-portal-nav> (then "Need changes?" and Edit my website, from their page's
 *   data-edit-mode link), the same pages as a bar along the bottom of a phone, and a link back to Home on every
 *   other page. A page shows for a client who has what it holds: Messages needs [data-form-portal] and Shop needs
 *   [data-shop-portal]; the rest are always there.
 *     data-page-short="Info"                         its name in the phone's bar, when the full one is too long
 *     data-page-about="Items, prices and photos"     its line in Home's list
 *     data-page-wide                                 a wider page, for the shop's table
 *   <nav data-portal-nav data-rail data-edit-href="/">  the pages as a side menu (their logo and name, Edit my
 *                                                  website, each page with its count, Let's talk at its foot); a
 *                                                  phone keeps the bar along the bottom. Without data-rail the
 *                                                  links run along the header as before. The client can drag
 *                                                  the menu into their own order (or Alt+Up/Down on a focused
 *                                                  item); it is kept on their device, "Usual order" undoes it.
 *   On Home: [data-home-date] today's date, [data-home-say] "2 things need you. Everything else is up to date."
 *   <div class="hm" data-home data-site-shot="brand/site-preview.jpg" data-site-href="/" data-site-name="theirsite.com">
 *   is Home itself, drawn whole here: a few numbers (Google Analytics, when the site has it), what needs them, then
 *   a short look at each page of theirs (Your website, Requests, Messages, Shop) with a link to all of it. The
 *   three data-site-* are the picture of their homepage, where it opens and the address shown on it.
 *   A page with no [data-page] gets none of this.
 * Your requests (their own page only): <section data-requests hidden> holding <ul data-requests-list>
 *   and <button data-requests-all hidden>. After login it lists what they've asked for and where each
 *   one stands: Received, Working on it, Stray Wolf has a question, Done, Not doing this one. It is the
 *   same status Stray Wolf picks in the admin (POST /api/my-requests). A question gets an Answer button
 *   (POST /api/my-request/answer {batch, n, text}). Nothing sent yet = one line saying so.
 * Your shop (their own page only): <section data-shop-portal hidden> holding <div data-shop-list>. For a client
 *   whose website sells things (kit/shop), it holds the shop manager, the same screen as Stray Wolf's admin:
 *   shop-manager.js and shop-manager.css, copied next to this file and fetched only when they have a shop
 *   (POST /api/my-shop and its calls; SW Core 2.2 or newer). Stray Wolf starts the shop and sets its kind of
 *   checkout. No shop = no Shop page.
 * Business info (their own page only): a box with data-info="hours", "contact" or "social" opens the business info
 *   editor as a page over the portal, every part on it as in Stray Wolf's admin, scrolled to the box's part
 *   (kit/info: info.js, info-editor.js and info-editor.css, copied next to this file). What they save there goes live on their website (POST /api/my-info and its calls; SW Core 2.5 or newer),
 *   and the box's "On your site now" list follows it. On an older service the box stays a note box.
 *   The box says what the website has today, so the editor starts from it:
 *     data-info-typed="09:00-14:00,10:00-15:00,...,closed"   the hours box: the week typed into the website, Sunday first
 *     data-note-fields / data-note-now (as for a note)       the contact lines and the social pages the site has a spot for
 * Messages from your website (their own page only): for a client whose website form sends to the notes service.
 *   Their page places an empty <section data-form-portal hidden> where it wants the list (and, anywhere, a
 *   [data-form-count] line for how many there are). It's a
 *   short inbox: one row per message (who, what they want, when, a dot while it's new) with Reply, Call, Mark
 *   replied and Delete (one tap, with Undo); a row opens to every answer and file; ticked rows (or Select all)
 *   are marked or deleted together (POST /api/my-form, /api/my-form/lead {id, status}, /lead/delete {id}).
 *   A message SW Core thinks looks like spam (2.15+, lead.spam: its reasons) gets an amber "Possible spam" tag with
 *   the reasons on hover and inside the open message. It is never hidden: a wrong guess must not lose a customer.
 *   "Emails go to" lets the client change where the emails go (POST /api/my-form/to {to}; a new address gets a
 *   short email at once). Form off in the admin, or an older service: no Messages page.
 * Let's talk: one button, which this script adds in the header beside Help when their page carries a
 *   data-booking-url. It opens that booking page in a new tab (so does any element with data-talk).
 * The Photos page (their own page only): a box with data-photos-page opens a full page instead of
 *   a small note (also at <portal>#photos). Adding photos (drag and drop, a few words each) and sending them
 *   from that page, which stays open for more, then
 *   "Photos you sent", each marked Received, Approved, On your site or Not used (Stray Wolf picks
 *   that in the admin; POST /api/my-photos and /api/my-photo {key}), then
 *   "On your site now" from <template data-site-photos> on their page:
 *     <img src="small.jpg" data-big="big.jpg" alt="what it shows" data-on="Homepage|About page">
 *   data-more="Your project pages have more photos." data-more-url="/projects" on the template adds a link.
 *   When the photos are on two or more pages, a row of page buttons (All, then each page with its count)
 *   shows one page at a time; Download all and the big view follow the page picked.
 */
(function () {
  "use strict";
  var S = document.currentScript; if (!S) return;
  var APP_V = "4";   // bump with every change to site-notes-app.js, so browsers and phones fetch the new copy
  var SITE = (S.getAttribute("data-site") || "site").toLowerCase(), K = "swn:" + SITE + ":";
  var IS_HUB = S.hasAttribute("data-hub") || S.hasAttribute("data-login");
  var LOGIN_URL = S.getAttribute("data-login-url") || "/portal/";
  var DOOR = S.getAttribute("data-door") || ".swt-badge";   // the hidden way in: hold this for a little over a second
  var DOOR_LOGO = DOOR !== "none" && S.getAttribute("data-door-logo") || "";   // the site's own logo: one more door
  if (DOOR_LOGO) DOOR += ", " + DOOR_LOGO;
  var APP = new URL("site-notes-app.js?v=" + APP_V, S.src).href;
  function lsGet(k) { try { return localStorage.getItem(K + k); } catch (e) { return null; } }
  // Logged in and within the limits (the app checks the same, and ends a login that ran out).
  function loggedIn() {
    var s = null; try { s = JSON.parse(lsGet("token") || "null"); } catch (e) {}
    var now = Date.now();
    return !!s && typeof s.t === "string" && now - s.seen < 2 * 36e5 && now - s.at < 24 * 36e5;
  }
  function app() {
    if (window.SWNotesTag) return;
    window.SWNotesTag = S;
    var x = document.createElement("script"); x.src = APP; x.async = false; document.head.appendChild(x);
  }
  var fetched = false;
  function prefetch() {
    if (fetched) return; fetched = true;
    var l = document.createElement("link"); l.rel = "prefetch"; l.href = APP; l.as = "script"; document.head.appendChild(l);
  }

  // The hidden door: press and hold the Stray Wolf badge (or data-door) for 0.9 seconds.
  // A press just beside it counts, and the pointer may drift a little while holding.
  // The site's own logo (data-door-logo) opens the same way, pressed on the logo itself.
  // A soft moonlight grows from it (the wolf's eyes glow orange too), then the light
  // washes over the whole screen and the client's page comes up out of it. Let go
  // early and the light fades away; a normal tap still follows the badge's link.
  var WASH = "#FFFDF8", WASH_KEY = "swn-moonlight";
  function door() {
    if (!DOOR || DOOR === "none" || IS_HUB) return;
    var doors = function () { return Array.prototype.slice.call(document.querySelectorAll(DOOR)); };
    var isLogo = function (el) { return !!DOOR_LOGO && el.matches(DOOR_LOGO); };
    // so a long press on a phone doesn't open the link menu or select text; a small door doesn't scroll
    // under the finger either, but a logo still does, because that is where a thumb starts a swipe
    var prep = function () { doors().forEach(function (el) { el.style.webkitTouchCallout = "none"; el.style.webkitUserSelect = "none"; el.style.userSelect = "none"; if (!isLogo(el)) el.style.touchAction = "none"; }); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", prep); else prep();
    var HOLD = 900;    // how long to hold, in ms (was 1200 until Nov 17 2026: Jeremy asked for about a quarter shorter)
    var REACH = 24;    // a press this many px outside the door still counts
    var DRIFT = 40;    // the pointer may wander this many px during the hold
    var THEIRS = "a, button, input, select, textarea, label, summary, [role=\"button\"]";   // a press on one of these is its own, never a near miss
    var timer = 0, glow = null, glowAnim = null, eyes = [], opened = false, startX = 0, startY = 0;
    var calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    function fixed(css) { var d = document.createElement("div"); d.setAttribute("aria-hidden", "true"); d.setAttribute("data-site-notes-light", ""); d.style.cssText = "position:fixed;pointer-events:none;z-index:2147483646;" + css; document.body.appendChild(d); return d; }
    function reset() {
      clearTimeout(timer); timer = 0;
      if (glow) {
        var g = glow; glow = null;
        if (glowAnim && g.animate) { var o = getComputedStyle(g).opacity, t = getComputedStyle(g).transform; glowAnim.cancel(); g.animate([{ opacity: o, transform: t }, { opacity: 0, transform: t }], { duration: 380, easing: "ease-out", fill: "forwards" }).onfinish = function () { g.remove(); }; }
        else g.remove();
      }
      eyes.forEach(function (e) { e.style.fill = ""; e.style.filter = ""; }); eyes = [];
    }
    function doorAt(e) {
      var on = e.target.closest && e.target.closest(DOOR);
      if (on || (e.target.closest && e.target.closest(THEIRS))) return on;
      var best = null, least = REACH;
      doors().forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (!r.width || isLogo(el)) return;   // a logo is big enough: only a press on it counts
        var off = Math.hypot(Math.max(r.left - e.clientX, 0, e.clientX - r.right), Math.max(r.top - e.clientY, 0, e.clientY - r.bottom));
        if (off <= least) { least = off; best = el; }
      });
      return best;
    }
    function start(e, el) {
      if (e.button > 0) return;
      reset(); opened = false; startX = e.clientX; startY = e.clientY; prefetch();
      var at = el.querySelector("[data-door-center]") || (el.matches(".swt-badge") && el.querySelector("svg g")) || el, r = at.getBoundingClientRect();
      var span = isLogo(el) ? Math.min(r.width, r.height) : Math.max(r.width, r.height);   // a wide logo glows as big as it is tall
      var cx = r.left + r.width / 2, cy = r.top + r.height / 2, size = Math.max(110, span * 3.4);
      eyes = Array.prototype.slice.call(el.querySelectorAll(".swt-e"));
      eyes.forEach(function (x) { x.style.transition = "fill 1.6s ease, filter 1.6s ease"; });
      // the moonlight: a soft round glow centred on the door that slowly brightens and swells
      glow = fixed("left:" + (cx - size / 2) + "px;top:" + (cy - size / 2) + "px;width:" + size + "px;height:" + size + "px;border-radius:50%;opacity:0;" +
        "mix-blend-mode:screen;background:radial-gradient(circle," + WASH + " 0," + WASH + " 9%,rgba(255,250,236,.85) 18%,rgba(255,240,214,.4) 38%,rgba(255,236,206,.12) 54%,rgba(255,236,206,0) 70%)");
      requestAnimationFrame(function () { eyes.forEach(function (x) { x.style.fill = "#EE6A35"; x.style.filter = "drop-shadow(0 0 3px #EE6A35)"; }); });
      if (glow.animate) glowAnim = glow.animate([{ opacity: 0, transform: "scale(.35)" }, { opacity: .7, transform: "scale(.8)", offset: .45 }, { opacity: 1, transform: "scale(1.3)" }], { duration: HOLD, easing: "cubic-bezier(.4,0,.7,1)", fill: "forwards" });
      else glow.style.opacity = "1";
      timer = setTimeout(function () {
        opened = true; timer = 0;
        try { sessionStorage.setItem(WASH_KEY, "1"); } catch (x) {}
        if (navigator.vibrate) try { navigator.vibrate(12); } catch (x) {}
        // then the light washes over everything, from the door outwards
        var far = Math.max(Math.hypot(cx, cy), Math.hypot(innerWidth - cx, cy), Math.hypot(cx, innerHeight - cy), Math.hypot(innerWidth - cx, innerHeight - cy));
        var d = far * 4 + 200, from = Math.min(1, size * .9 / d), wash = fixed("left:" + (cx - d / 2) + "px;top:" + (cy - d / 2) + "px;width:" + d + "px;height:" + d + "px;border-radius:50%;background:radial-gradient(circle," + WASH + " 0," + WASH + " 50%,rgba(255,253,248,.85) 66%,rgba(255,250,236,.35) 84%,rgba(255,250,236,0) 100%);transform:scale(" + from + ")");
        var go = function () { location.href = LOGIN_URL; };
        if (calm || !wash.animate) { wash.style.transform = "none"; setTimeout(go, 120); return; }
        wash.animate([{ transform: "scale(" + from + ")" }, { transform: "scale(1)" }], { duration: 800, easing: "cubic-bezier(.6,0,.8,.5)", fill: "forwards" }).onfinish = go;
        setTimeout(go, 1200);                  // in case the animation never reports back
      }, HOLD);
    }
    document.addEventListener("pointerdown", function (e) { var el = doorAt(e); if (el) start(e, el); }, true);
    document.addEventListener("pointermove", function (e) { if (timer && Math.hypot(e.clientX - startX, e.clientY - startY) > DRIFT) reset(); }, true);
    ["pointerup", "pointercancel"].forEach(function (n) { window.addEventListener(n, function () { if (timer && !opened) reset(); }, true); });
    // after a full hold, the badge's own link must not open as well
    document.addEventListener("click", function (e) { if (opened) { e.preventDefault(); e.stopPropagation(); } }, true);
    document.addEventListener("contextmenu", function (e) { if (timer || opened) e.preventDefault(); }, true);
    document.addEventListener("dragstart", function (e) { if (e.target.closest && e.target.closest(DOOR)) e.preventDefault(); }, true);
    // coming back with the browser's Back button: no leftover light
    window.addEventListener("pageshow", function (e) { if (e.persisted) { opened = false; Array.prototype.forEach.call(document.querySelectorAll("[data-site-notes-light]"), function (d) { d.remove(); }); } });
  }
  // The portal comes in only where it's used: their own page, Edit mode (logged in and switched on), or a spot to show.
  if (IS_HUB || /^#sw-find=/.test(location.hash) || (loggedIn() && lsGet("on") === "1")) app();
  door();   // every page but their own: hold the badge or the logo
})();
