/* Pustakālaya: web edition. Service worker (offline reading).
 *
 * Written into the site root by tools/site_hooks.py after every `mkdocs build`; the version below is a hash
 * of the built site, so each deploy installs a new worker and replaces the old caches.
 *
 *   pages (.html)                      the copy cached since this deploy first (the caches are per deploy, so it
 *                                      is current); otherwise network first, cached copy when offline or slow
 *   search index                       cache first (per deploy); fetched only when the reader first searches.
 *                                      A page of a book gets that book's index (<book>/search.json), the
 *                                      shelf and the other pages the titles of the whole library
 *   images, styles, scripts, fonts     cache first
 *   Google Fonts, MathJax (CDN)        kept after first use, so fonts and mathematics work offline
 *   volumes kept for offline reading   the "bjp-offline" cache, filled by assets/app.js; kept across deploys
 *   videos (.mp4, .webm, ...)          from the kept volume when there is one (answering range requests, which players make),
 *                                      otherwise straight from the network
 *   linked books (assets/remote.js)    the text of a chapter from the source's API: network first; the copy kept for
 *                                      offline reading ("pk-remote-kept", kept across deploys) or read lately when
 *                                      offline or slow. Their pictures: the kept copy first, otherwise the network
 */
"use strict";

var VERSION = "6e00461b54cb";
var SHELL = ["index.html", "books.html", "about.html", "install.html", "publish.html", "offline.html", "sitemap.xml", "manifest.webmanifest", "library.json", "subjects/anthropology.html", "subjects/architecture.html", "subjects/arts.html", "subjects/astronomy.html", "subjects/epics.html", "subjects/geography.html", "subjects/history.html", "subjects/iks-arts.html", "subjects/iks-ayurveda.html", "subjects/iks-darsana.html", "subjects/iks-ganita.html", "subjects/iks-itihasa.html", "subjects/iks-kavya.html", "subjects/iks-polity.html", "subjects/iks-sabda.html", "subjects/iks-science.html", "subjects/iks-traditions.html", "subjects/iks-veda.html", "subjects/iks.html", "subjects/index.html", "subjects/indian-history.html", "subjects/language-literature.html", "subjects/languages.html", "subjects/law-polity.html", "subjects/literature.html", "subjects/medicine.html", "subjects/music-performance.html", "subjects/philosophy-religion.html", "subjects/philosophy.html", "subjects/religion.html", "subjects/sacred-texts.html", "subjects/sanskrit.html", "subjects/science.html", "subjects/social-sciences.html", "subjects/society-culture.html", "subjects/traditional-medicine.html", "assets/app.css", "assets/app.js", "assets/extra.css", "assets/icons/apple-touch-icon.png", "assets/icons/favicon-32.png", "assets/icons/favicon.svg", "assets/icons/icon-192.png", "assets/icons/icon-512.png", "assets/icons/logo.svg", "assets/icons/maskable-512.png", "assets/images/favicon.png", "assets/javascripts/bundle.d7400e89.min.js", "assets/javascripts/workers/search.2c215733.min.js", "assets/library-data.js", "assets/mathjax.js", "assets/quiz.css", "assets/quiz.js", "assets/reader.css", "assets/reader.js", "assets/remote.css", "assets/remote.js", "assets/scans.css", "assets/scans.js", "assets/slides-deck.js", "assets/slides.css", "assets/slides.js", "assets/speak.css", "assets/speak.js", "assets/stylesheets/main.ec1eaa64.min.css", "assets/stylesheets/palette.ab4e12ef.min.css", "assets/theme.css", "assets/vendor/fonts/noto-serif-devanagari-400.woff2", "assets/vendor/fonts/noto-serif-devanagari-700.woff2", "assets/vendor/fonts/noto-serif-devanagari.OFL.txt", "assets/viz-kit.js", "assets/viz.css", "assets/viz.js"];
var BOOKS = ["rare-epics-2/lib-qxlk-tantravartikatranslationvolume-2-ganganathajha-1924-bibliothe-text", "rare-epics-2/lib-thevishnupuranaasystemofhindumythologyandtraditionvolv-text", "rare-epics-2/lib-bhagavad-gita-english-translation-by-annie-besant-text", "rare-epics-2/lib-ims0523-ramayana-1933-1762507916000-text", "rare-epics-2/lib-rkas-504-studiesinsanskri0000unse-text", "rare-epics-2/lib-the-ramayana-manmatha-nath-dutt-text", "rare-epics-2/lib-kmm-0165-ramayana-polity-1941-text", "rare-epics-2/lib-india-history-resource-94311-text", "rare-epics-2/lib-kamandakiyanitis00kamarich-text", "rare-epics-2/lib-kamasutraofvatsy00vatsuoft-text", "rare-epics-2/lib-mahabharataofkri08calcuoft-text", "rare-epics-2/lib-metricaltranslat00muiruoft-text", "rare-epics-2/lib-onehundredpoemso00kabiuoft-text", "rare-epics-2/lib-satakasofbhartri00bharuoft-text", "rare-epics-2/lib-specimensofoldin00grifuoft-text", "rare-epics-2/lib-talespoemsofsout00robiiala-text", "rare-epics-2/lib-harsacaritaofban00banaiala-text", "rare-epics-2/lib-indiannightsente00swynuoft-text", "rare-epics-2/lib-indianidyllsfro03arnogoog-text", "rare-epics-2/lib-kingsofkashmira03kalhuoft-text", "rare-epics-2/lib-mahabharataepic00duttgoog-text", "rare-epics-2/lib-mahabharatakris03ganggoog-text", "rare-epics-2/lib-metricaltransla00muirgoog-text", "rare-epics-2/lib-notesonbhagavad00judggoog-text", "rare-epics-2/lib-religiousandmor00muirgoog-text", "rare-epics-2/lib-religiousandmor01muirgoog-text", "rare-epics-2/lib-rmyanvlmkitrans00grifgoog-text", "rare-epics-2/lib-shriramachandra00besagoog-text", "rare-epics-2/lib-songcelestialor00unkngoog-text", "rare-epics-2/lib-strayleavesfrom00conggoog-text", "rare-epics-2/lib-strayleavesfrom00heargoog-text", "rare-epics-2/lib-studiesinbhagav00dreagoog-text", "rare-epics-2/lib-the-ramayana-volume-three-text", "rare-epics-2/lib-translationseco00khangoog-text", "rare-epics-2/lib-in-ernet-dli-2015-101523-text", "rare-epics-2/lib-in-ernet-dli-2015-126021-text", "rare-epics-2/lib-in-ernet-dli-2015-217254-text", "rare-epics-2/lib-in-ernet-dli-2015-274255-text", "rare-epics-2/lib-in-ernet-dli-2015-283010-text", "rare-epics-2/lib-in-ernet-dli-2015-283488-text", "rare-epics-2/lib-psalmsofmarathas0000unse-text", "rare-epics-2/lib-specimenstransl00mahgoog-text", "rare-epics-2/lib-studiesinbhagav00dasgoog-text", "rare-epics-2/lib-translationsofsh0000klid-text", "rare-epics-2/lib-dathvansaorhis00mutuuoft-text", "rare-epics-2/lib-in-ernet-dli-2015-232988-text", "rare-epics-2/lib-in-ernet-dli-2015-283495-text", "rare-epics-2/lib-in-ernet-dli-2015-502863-text", "rare-epics-2/lib-tribescastesofce0001rvru-text", "rare-epics-2/lib-in-ernet-dli-2015-36413-text", "rare-epics-2/lib-in-ernet-dli-2015-40218-text", "rare-epics-2/lib-in-ernet-dli-2015-40655-text", "rare-epics-2/lib-in-ernet-dli-2015-40656-text", "rare-epics-2/lib-in-ernet-dli-2015-47940-text", "rare-epics-2/lib-in-ernet-dli-2015-61874-text", "rare-epics-2/lib-in-ernet-dli-2015-82892-text", "rare-epics-2/lib-mahabharatakris00rygoog-text", "rare-epics-2/lib-rmyanatulsids00unkngoog-text", "rare-epics-2/lib-rmyanatulsids02growgoog-text", "rare-epics-2/lib-rmyanatulsids03growgoog-text", "rare-epics-2/lib-sciencebreathan00rmgoog-text", "rare-epics-2/lib-worksbylatehorace09wils-text", "rare-epics-2/lib-indianpoetry00jayagoog-text", "rare-epics-2/lib-mahaviracharitaa00bhav-text", "rare-epics-2/lib-psalmsofmarathas00macn-text", "rare-epics-2/lib-sacontalorfatalr00kali-text", "rare-epics-2/lib-scenesfromramaya00vlmk-text", "rare-epics-2/lib-specimensofoldin00grif-text", "rare-epics-2/lib-suhkililihkiusuh00naga-text", "rare-epics-2/lib-deccannurserytal00kinc-text", "rare-epics-2/lib-kanareseliteratu00rice-text", "rare-epics-2/lib-tamilstudiesores00srin-text", "rare-epics-2/lib-indiansongofson00jaya-text", "rare-epics-2/lib-shriramachandra00besa-text", "rare-epics-2/lib-songsofkabir00kabi-0-text", "rare-epics-2/lib-vishnupurnsyst52wils-text", "rare-epics-2/lib-in-gov-ignca-13852-text", "rare-epics-2/lib-in-gov-ignca-14852-text", "rare-epics-2/lib-in-gov-ignca-19458-text", "rare-epics-2/lib-in-gov-ignca-19470-text", "rare-epics-2/lib-in-gov-ignca-20035-text", "rare-epics-2/lib-in-gov-ignca-21416-text", "rare-epics-2/lib-in-gov-ignca-21452-text", "rare-epics-2/lib-in-gov-ignca-23519-text", "rare-epics-2/lib-in-gov-ignca-23520-text", "rare-epics-2/lib-in-gov-ignca-24134-text", "rare-epics-2/lib-in-gov-ignca-27228-text", "rare-epics-2/lib-in-gov-ignca-30951-text", "rare-epics-2/lib-in-gov-ignca-30954-text", "rare-epics-2/lib-in-gov-ignca-32861-text", "rare-epics-2/lib-in-gov-ignca-33674-text", "rare-epics-2/lib-in-gov-ignca-34435-text", "rare-epics-2/lib-in-gov-ignca-34481-text", "rare-epics-2/lib-in-gov-ignca-35309-text", "rare-epics-2/lib-in-gov-ignca-35448-text", "rare-epics-2/lib-in-gov-ignca-35493-text", "rare-epics-2/lib-in-gov-ignca-35507-text", "rare-epics-2/lib-in-gov-ignca-35508-text", "rare-epics-2/lib-in-gov-ignca-35516-text", "rare-epics-2/lib-in-gov-ignca-35571-text", "rare-epics-2/lib-in-gov-ignca-35705-text", "rare-epics-2/lib-in-gov-ignca-35913-text", "rare-epics-2/lib-in-gov-ignca-2782-text", "rare-epics-2/lib-in-gov-ignca-5997-text", "rare-epics-2/lib-in-gov-ignca-7974-text", "rare-epics-2/lib-in-gov-ignca-8465-text", "rare-epics-2/lib-in-gov-ignca-8928-text", "rare-epics-2/lib-in-gov-ignca-8942-text", "rare-epics-2/lib-in-gov-ignca-8975-text", "rare-epics-2/lib-in-gov-ignca-9084-text", "rare-epics-2/lib-in-gov-ignca-9085-text", "rare-epics-2/lib-in-gov-ignca-9086-text", "rare-epics-2/lib-in-gov-ignca-9149-text", "rare-epics-2/lib-shri-rama-chandra-text", "rare-epics-2/lib-jatakatales00fran-text", "rare-epics-2/lib-cu31924087027482-text", "rare-epics-2/lib-dli-ernet-238060-text", "rare-epics-2/lib-biostor-281358-text", "rare-epics-2/lib-bwb-c0-bxm-611-text", "rare-epics-2/lib-bwb-c0-bxm-613-text", "rare-epics-2/lib-bwb-c0-bxm-616-text", "rare-epics-2/lib-bwb-c0-bxm-617-text", "rare-epics-2/lib-bwb-c0-bxm-619-text", "rare-epics-2/lib-ic-2310747-text", "rare-epics-2/lib-ic-2310779-text", "rare-epics-2/lib-ic-2311229-text", "rare-epics-2/lib-ic-2311247-text", "rare-epics-2/lib-ic-2543000-text", "rare-epics-2/lib-ic-2543001-text", "rare-epics-2/lib-ic-2543650-text", "rare-epics-2/lib-ic-2543696-text", "rare-epics-2/lib-ic-2543706-text", "rare-epics-2/lib-ic-2543759-text", "rare-epics-2/lib-ic-2543819-text", "rare-epics-2/lib-ic-2543836-text", "rare-epics-2/lib-ic-2543837-text", "rare-epics-2/lib-ic-2543868-text", "rare-epics-2/lib-ic-2543935-text", "rare-epics-2/lib-ic-2544057-text", "rare-epics-2/lib-ic-2544129-text", "rare-epics-2/lib-ic-2544181-text", "rare-epics-2/lib-ic-2544182-text", "rare-epics-2/lib-ic-2544187-text", "rare-epics-2/lib-ic-2544298-text", "rare-epics-2/lib-ic-2544357-text", "rare-epics-2/lib-ic-2544419-text", "rare-epics-2/lib-ic-2545136-text", "rare-epics-2/lib-ic-2545615-text", "rare-epics-2/lib-ic-2546679-text", "rare-epics-2/lib-ic-2546802-text", "rare-epics-2/lib-ic-2550200-text", "rare-epics-2/lib-ic-2562409-text", "rare-epics-2/lib-ic-2563355-text", "rare-epics-2/lib-ic-2563707-text", "rare-epics-2/lib-ic-2564431-text", "rare-epics-2/lib-ic-2564484-text", "rare-epics-2/lib-ic-2564580-text", "rare-epics-2/lib-ic-2564611-text", "rare-epics-2/lib-ic-2564643-text", "rare-epics-2/lib-ic-2564737-text", "rare-epics-2/lib-ic-2564784-text", "rare-epics-2/lib-ic-2565420-text", "rare-epics-2/lib-ic-2565522-text", "rare-epics-2/lib-ic-2565888-text", "rare-epics-2/lib-ic-2566055-text", "rare-epics-2/lib-ic-2566150-text", "rare-epics-2/lib-ic-2566253-text", "rare-epics-2/lib-ic-2566264-text", "rare-epics-2/lib-ic-2566473-text", "rare-epics-2/lib-ic-2566474-text", "rare-epics-2/lib-ic-2566486-text", "rare-epics-2/lib-ic-2566517-text", "rare-epics-2/lib-ic-2566533-text", "rare-epics-2/lib-ic-2566600-text", "rare-epics-2/lib-ic-2566626-text", "rare-epics-2/lib-ic-2566658-text", "rare-epics-2/lib-ic-2566693-text", "rare-epics-2/lib-ic-2566704-text", "rare-epics-2/lib-ic-2566860-text", "rare-epics-2/lib-ic-2567838-text", "rare-epics-2/lib-ic-2569186-text", "rare-epics-2/lib-ic-2641335-text", "rare-epics-2/lib-ic-2663504-text", "rare-epics-2/lib-ic-2664571-text", "rare-epics-2/lib-ic-2664795-text", "rare-epics-2/lib-ic-2664806-text", "rare-epics-2/lib-ic-2664810-text", "rare-epics-2/lib-ic-2665482-text", "rare-epics-2/lib-ic-2666199-text", "rare-epics-2/lib-ic-2669923-text", "rare-epics-2/lib-ic-2671291-text", "rare-epics-2/lib-ic-2671416-text", "rare-epics-2/lib-ic-2672102-text", "rare-epics-2/lib-ic-2674809-text", "rare-epics-2/lib-ic-2676002-text", "rare-epics-2/lib-ic-2676215-text", "rare-epics-2/lib-ic-2682854-text", "rare-epics-2/lib-ic-2685151-text", "rare-epics-2/lib-ic-3009489-text", "rare-epics-2/lib-ic-3009555-text", "rare-epics-2/lib-ic-3009688-text", "rare-epics-2/lib-ic-3016620-text", "rare-epics-2/lib-ic-3017620-text", "rare-epics-2/lib-ic-3023495-text", "rare-epics-2/lib-ic-3024255-text", "rare-epics-2/lib-ic-3024306-text", "rare-epics-2/lib-ic-3024308-text", "rare-epics-2/lib-ic-3024566-text", "rare-epics-2/lib-ic-3032488-text", "rare-epics-2/lib-ic-3038386-text", "rare-epics-2/lib-ic-3040167-text", "rare-epics-2/lib-ic-3070097-text", "rare-epics-2/lib-ic-3070573-text", "rare-epics-2/lib-ic-3070578-text", "rare-epics-2/lib-ic-3071166-text", "rare-epics-2/lib-ic-3071923-text", "rare-epics-2/lib-ic-3071934-text", "rare-epics-2/lib-ic-3071971-text", "rare-epics-2/lib-ic-3072371-text", "rare-epics-2/lib-ic-3072482-text", "rare-epics-2/lib-ic-3072720-text", "rare-epics-2/lib-ic-3076494-text", "rare-epics-2/lib-ic-3076705-text", "rare-epics-2/lib-ic-3080113-text", "rare-epics-2/lib-ic-3080531-text", "rare-epics-2/lib-ic-3085043-text", "rare-epics-2/lib-ic-3090515-text", "rare-epics-2/lib-ic-3092385-text", "rare-epics-2/lib-ic-239747-text", "rare-epics-2/lib-ic-239751-text", "rare-epics-2/lib-ic-239903-text", "rare-epics-2/lib-ic-239938-text", "rare-epics-2/lib-ic-239969-text", "rare-epics-2/lib-ic-240109-text", "rare-epics-2/lib-ic-240332-text", "rare-epics-2/lib-ic-241271-text"];                           // the books' folders, longest first
var OTHER_SHELVES = [];                 // the folders of the library's other shelves inside this scope (their own workers)

var SCOPE = self.registration.scope;               // the site root, ending in "/"
var SCOPE_PATH = new URL(SCOPE).pathname;
var PRE = "bjp-";
// a site in a subfolder of its host (https://host/reserve/) names its own caches, so that two sites of one host
// never delete each other's caches when a new edition activates
var TAG = SCOPE_PATH === "/" ? "" : SCOPE_PATH.replace(/^\/+|\/+$/g, "").replace(/[^a-z0-9]+/gi, "-") + "-";
var SHELL_CACHE = PRE + TAG + "shell-" + VERSION;
var PAGES_CACHE = PRE + TAG + "pages-" + VERSION;
var STATIC_CACHE = PRE + TAG + "static-" + VERSION;
var OWN_CACHE = new RegExp("^" + PRE + TAG + "(?:shell|pages|static)-");
var EXT_CACHE = PRE + "ext";                         // fonts and MathJax: versioned URLs, kept across deploys
var KEEP_CACHE = PRE + "offline";                    // volumes kept for offline reading
var MAX_PAGES = 160, MAX_STATIC = 400, MAX_EXT = 160;
var SLOW_MS = 3500;                                  // after this, a cached page is shown while the network catches up
var STATIC_RE = /\.(css|js|mjs|json|png|jpe?g|gif|webp|avif|svg|ico|woff2?|ttf|otf|webmanifest|xml|txt)$/i;
var MATHJAX = "https://cdn.jsdelivr.net/npm/mathjax@";
var REMOTE_KEPT = "pk-remote-kept";                  // linked books kept for offline reading (written by assets/remote.js)
var REMOTE_CACHE = "pk-remote-recent", MAX_REMOTE = 80;   // the chapters of linked books read lately
var REMOTE_API = /^https:\/\/(?:[a-z-]+\.(?:wikibooks|wikisource)\.org\/w\/api\.php\?|raw\.githubusercontent\.com\/standardebooks\/[^?#]+\.xhtml$)/;
var REMOTE_IMG = /^https:\/\/(?:(?:upload|thumb)\.wikimedia\.org\/|raw\.githubusercontent\.com\/standardebooks\/[^?#]+\.(?:png|jpe?g|gif|svg|webp)$)/;

/* ------------------------------------------------------------------ install and activate */
self.addEventListener("install", function (event) {
  event.waitUntil(caches.open(SHELL_CACHE).then(function (cache) {
    return Promise.all(SHELL.map(function (p) {
      var url = SCOPE + p;
      return fetch(new Request(url, { cache: "reload", credentials: "same-origin" })).then(function (res) {
        if (!res.ok) throw new Error("precache " + p + ": " + res.status);
        return cache.put(url, res);
      });
    }));
  }));
});

self.addEventListener("activate", function (event) {
  event.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) {
      return OWN_CACHE.test(k) && k.slice(-VERSION.length - 1) !== "-" + VERSION;
    }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("message", function (event) {
  var d = event.data || {};
  if (d.type === "skip-waiting") self.skipWaiting();
  else if (d.type === "version" && event.source) event.source.postMessage({ type: "version", version: VERSION });
});

/* ------------------------------------------------------------------ helpers */
function matchIn(req, names, opts) {
  var i = 0;
  function next() {
    if (i >= names.length) return Promise.resolve(undefined);
    var name = names[i++];
    return caches.open(name).then(function (c) { return c.match(req, opts); }).then(function (r) { return r || next(); });
  }
  return next();
}

function trim(name, max) {
  return caches.open(name).then(function (c) {
    return c.keys().then(function (keys) {
      var extra = keys.length - max, ps = [];
      for (var i = 0; i < extra; i++) ps.push(c.delete(keys[i]));
      return Promise.all(ps);
    });
  });
}

function usable(res) { return res && (res.ok || res.type === "opaque"); }

/* the address under which a page is cached: no query, "…/" stored as "…/index.html" */
function pageKey(url) {
  var p = url.pathname;
  if (p.charAt(p.length - 1) === "/") p += "index.html";
  return url.origin + p;
}

function isPage(rel) {
  return rel === "" || /\/$/.test(rel) || /\.html$/i.test(rel);
}

/* ------------------------------------------------------------------ strategies */
function pageResponse(event, req, url) {
  var key = pageKey(url);
  return caches.open(PAGES_CACHE).then(function (c) { return c.match(key, { ignoreSearch: true }); }).then(function (hit) {
    return hit || pageFromNetwork(event, req, url, key);
  }, function () { return pageFromNetwork(event, req, url, key); });
}

function pageFromNetwork(event, req, url, key) {
  var cached = function () { return matchIn(key, [PAGES_CACHE, KEEP_CACHE, SHELL_CACHE], { ignoreSearch: true }); };
  var net = fetch(req);
  // the copy is stored in the background (the event is kept alive until it is written)
  event.waitUntil(net.then(function (res) {
    if (!(res && res.ok && res.type === "basic" && !res.redirected)) return null;
    var a = res.clone(), b = res.clone();
    return Promise.all([
      caches.open(PAGES_CACHE).then(function (c) { return c.put(key, a); }).then(function () { return trim(PAGES_CACHE, MAX_PAGES); }),
      // a page of a kept volume is refreshed in place
      caches.open(KEEP_CACHE).then(function (c) { return c.match(key).then(function (old) { return old ? c.put(key, b) : null; }); })
    ]);
  }).catch(function () { /* offline or storage full */ }));
  return new Promise(function (resolve) {
    var done = false;
    function finish(r) { if (!done) { done = true; resolve(r); } }
    var timer = setTimeout(function () {
      cached().then(function (r) { if (r) finish(r); });
    }, SLOW_MS);
    net.then(function (res) { clearTimeout(timer); finish(res); }, function () {
      clearTimeout(timer);
      cached().then(function (r) { finish(r || fallback(req, url)); });
    });
  });
}

/* not cached and no network: a full page load goes to the offline page; a page fetched by script fails,
   so that the theme falls back to a full page load (which then lands on the offline page) */
function fallback(req, url) {
  if (req.mode === "navigate") {
    var rel = url.pathname.indexOf(SCOPE_PATH) === 0 ? url.pathname.slice(SCOPE_PATH.length) : "";
    return Response.redirect(SCOPE + "offline.html" + (rel ? "?from=" + encodeURIComponent(rel) : ""), 302);
  }
  return Response.error();
}

function cacheFirst(event, req, store, max) {
  // the site's own style sheets and scripts are linked as assets/x.css?v=<content mark>: the copy of this edition is
  // kept under the plain name (the caches are those of this edition only)
  var own = new URL(req.url).origin === self.location.origin;
  return matchIn(req, [SHELL_CACHE, STATIC_CACHE, KEEP_CACHE, EXT_CACHE], own ? { ignoreSearch: true } : undefined).then(function (hit) {
    if (hit) return hit;
    return fetch(req).then(function (res) {
      if (usable(res)) {
        var copy = res.clone();
        event.waitUntil(caches.open(store).then(function (c) { return c.put(req, copy); })
          .then(function () { return trim(store, max); }).catch(function () { /* ignore */ }));
      }
      return res;
    });
  });
}

function networkFirst(event, req, store) {
  return fetch(req).then(function (res) {
    if (res && res.ok) {
      var copy = res.clone();
      event.waitUntil(caches.open(store).then(function (c) { return c.put(req, copy); }).catch(function () { /* ignore */ }));
    }
    return res;
  }, function () {
    return matchIn(req, [store, SHELL_CACHE, STATIC_CACHE], { ignoreSearch: true }).then(function (r) { return r || Response.error(); });
  });
}

function staleWhileRevalidate(event, req, store) {
  var net = fetch(req);
  event.waitUntil(net.then(function (res) {
    if (!usable(res)) return null;
    return caches.open(store).then(function (c) { return c.put(req, res.clone()); });
  }).catch(function () { /* offline: a cached copy is used */ }));
  return caches.open(store).then(function (c) { return c.match(req); }).then(function (hit) {
    return hit || net.then(function (res) { return res.clone(); }, function () { return Response.error(); });
  });
}

/* the search index for the page that asks for it: its book's, or the titles of the library */
function searchIndex(event, req) {
  var page = "";
  try {
    var ref = new URL(req.referrer);
    if (ref.origin === self.location.origin && ref.pathname.indexOf(SCOPE_PATH) === 0) page = ref.pathname.slice(SCOPE_PATH.length);
  } catch (e) { page = ""; }
  var book = null;
  for (var i = 0; i < BOOKS.length; i++) {
    if (page.indexOf(BOOKS[i] + "/") === 0) { book = BOOKS[i]; break; }
  }
  var url = SCOPE + (book ? book + "/search.json" : "search/titles.json");
  return cacheFirst(event, new Request(url, { credentials: "same-origin" }), STATIC_CACHE, MAX_STATIC);
}

/* a video of a kept volume: players ask for byte ranges, which a cached whole file must answer with 206 */
var MEDIA_RE = /\.(mp4|m4v|webm|ogv)$/i;
function mediaResponse(event, req) {
  var range = req.headers.get("range");
  return matchIn(req.url, [KEEP_CACHE, STATIC_CACHE], { ignoreSearch: true }).then(function (hit) {
    if (!hit) return fetch(req);
    if (!range) return hit;
    return hit.arrayBuffer().then(function (buf) {
      var m = /bytes=(\d*)-(\d*)/.exec(range), size = buf.byteLength;
      var start = m && m[1] !== "" ? parseInt(m[1], 10) : 0;
      var end = m && m[2] !== "" ? Math.min(parseInt(m[2], 10), size - 1) : size - 1;
      if (m && m[1] === "" && m[2] !== "") { start = Math.max(0, size - parseInt(m[2], 10)); end = size - 1; }
      if (start >= size || start > end) return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + size } });
      return new Response(buf.slice(start, end + 1), { status: 206, statusText: "Partial Content", headers: {
        "Content-Type": hit.headers.get("Content-Type") || "video/mp4",
        "Content-Range": "bytes " + start + "-" + end + "/" + size,
        "Content-Length": String(end - start + 1)
      } });
    });
  }, function () { return fetch(req); });
}

/* the text of a chapter of a linked book: from the source when it answers in time, else the copy on this device */
function remoteText(event, req) {
  var cached = function () { return matchIn(req.url, [REMOTE_KEPT, REMOTE_CACHE], { ignoreVary: true }); };
  var net = fetch(req);
  event.waitUntil(net.then(function (res) {
    if (!(res && res.ok && res.type !== "opaque")) return null;
    var copy = res.clone();
    return caches.open(REMOTE_CACHE).then(function (c) { return c.put(req.url, copy); }).then(function () { return trim(REMOTE_CACHE, MAX_REMOTE); });
  }).catch(function () { /* offline or storage full */ }));
  return new Promise(function (resolve) {
    var done = false;
    function finish(r) { if (!done) { done = true; resolve(r); } }
    var timer = setTimeout(function () { cached().then(function (r) { if (r) finish(r); }); }, SLOW_MS);
    net.then(function (res) { clearTimeout(timer); finish(res); }, function () {
      clearTimeout(timer);
      cached().then(function (r) { finish(r || Response.error()); });
    });
  });
}

function remoteImage(event, req) {
  return matchIn(req.url, [REMOTE_KEPT], { ignoreVary: true }).then(function (hit) { return hit || fetch(req); }, function () { return fetch(req); });
}

/* ------------------------------------------------------------------ routing */
self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  // "Keep for offline reading" (assets/app.js) stores its own copies: pass its requests straight through
  if (req.headers.get("X-BJP-Keep")) return;
  var url = new URL(req.url);
  if (url.origin === self.location.origin) {
    if (url.pathname.indexOf(SCOPE_PATH) !== 0) return;
    for (var s = 0; s < OTHER_SHELVES.length; s++) if (url.pathname.indexOf(OTHER_SHELVES[s]) === 0) return;
    var rel = url.pathname.slice(SCOPE_PATH.length);
    if (rel === "sw.js" || rel.indexOf("livereload") === 0) return;
    if (isPage(rel)) { event.respondWith(pageResponse(event, req, url)); return; }
    if (rel === "search/search_index.json") { event.respondWith(searchIndex(event, req)); return; }
    if (rel.indexOf("search/") === 0) { event.respondWith(cacheFirst(event, req, STATIC_CACHE, MAX_STATIC)); return; }
    if (rel === "library.json" || rel === "sitemap.xml" || rel === "manifest.webmanifest") {
      event.respondWith(networkFirst(event, req, STATIC_CACHE));
      return;
    }
    if (MEDIA_RE.test(rel)) { event.respondWith(mediaResponse(event, req)); return; }
    if (STATIC_RE.test(rel)) event.respondWith(cacheFirst(event, req, STATIC_CACHE, MAX_STATIC));
    return;
  }
  if (REMOTE_API.test(req.url)) { event.respondWith(remoteText(event, req)); return; }
  if (REMOTE_IMG.test(req.url)) { event.respondWith(remoteImage(event, req)); return; }
  if (url.hostname === "fonts.googleapis.com") event.respondWith(staleWhileRevalidate(event, req, EXT_CACHE));
  else if (url.hostname === "fonts.gstatic.com" || req.url.indexOf(MATHJAX) === 0) event.respondWith(cacheFirst(event, req, EXT_CACHE, MAX_EXT));
});
