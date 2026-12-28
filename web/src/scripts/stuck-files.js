/*
 * Repairs a page whose script or stylesheet failed to load, then reloads it once. Just after a deploy a new
 * build file can be a 404 for a minute, and until 28 December 2026 browsers were told to keep that 404 for a
 * year, so the dashboard stayed on its loading boxes. Inlined in the <head> of every page (layouts/Base.astro):
 * as a file of its own it could get stuck the same way.
 */
(function () {
  var KEY = 'sendm8-repair';
  /* At most this many reloads in this long, so a file that's really gone can't loop the page. */
  var MAX_RELOADS = 2;
  var WITHIN_MS = 10 * 60 * 1000;
  /* A deploy takes a minute or so to reach everywhere: how often to look again for a file that's missing. */
  var LOOKS = 6;
  var LOOK_EVERY_MS = 5000;
  var running = false;
  var typed = false;

  /* A build file's plain address, or null for anything else. */
  function buildFile(address) {
    try {
      var url = new URL(address, location.href);
      return url.origin === location.origin && url.pathname.indexOf('/_astro/') === 0 ? url.origin + url.pathname : null;
    } catch (e) {
      return null;
    }
  }

  function recentReloads() {
    var times = JSON.parse(sessionStorage.getItem(KEY) || '[]');
    return times.filter(function (at) {
      return Date.now() - at < WITHIN_MS;
    });
  }

  /* Every build file the page names or has asked for. */
  function pageFiles() {
    var found = [];
    document.querySelectorAll('script[src], link[href], astro-island').forEach(function (el) {
      ['src', 'href', 'component-url', 'renderer-url'].forEach(function (name) {
        if (el.getAttribute(name)) found.push(el.getAttribute(name));
      });
    });
    performance.getEntriesByType('resource').forEach(function (entry) {
      found.push(entry.name);
    });
    return found.map(buildFile).filter(Boolean);
  }

  /*
   * Asks for each file the way the page would, which gives the browser's kept copy, and past that copy when
   * it's an error. Follows each script's imports, as the page never got to ask for those of a script that failed.
   */
  async function check(files) {
    var seen = new Set(files);
    var queue = Array.from(seen);
    var result = { repaired: 0, missing: [] };
    async function worker() {
      while (queue.length) {
        var file = queue.shift();
        var res = await fetch(file);
        if (!res.ok) {
          res = await fetch(file, { cache: 'reload' });
          if (!res.ok) {
            result.missing.push(file);
            continue;
          }
          result.repaired++;
        }
        if (!/\.js$/.test(file)) continue;
        var names = (await res.text()).match(/["'`](?:\.\/|\/?_astro\/)[\w.~@-]+\.(?:js|css)["'`]/g) || [];
        names.forEach(function (quoted) {
          var next = new URL('/_astro/' + quoted.slice(1, -1).split('/').pop(), location.href).href;
          if (!seen.has(next)) {
            seen.add(next);
            queue.push(next);
          }
        });
      }
    }
    await Promise.all([worker(), worker(), worker(), worker(), worker(), worker()]);
    return result;
  }

  async function repair() {
    if (running) return;
    running = true;
    try {
      var reloads = recentReloads();
      if (reloads.length >= MAX_RELOADS) return;
      var broken = false;
      var files = pageFiles();
      for (var look = 0; look < LOOKS; look++) {
        if (look)
          await new Promise(function (done) {
            setTimeout(done, LOOK_EVERY_MS);
          });
        var result = await check(files);
        if (result.repaired || result.missing.length) broken = true;
        files = result.missing;
        if (!files.length) break;
      }
      /*
       * Nothing was missing: some other error, which a reload wouldn't fix. Still missing: the page itself may
       * be from before the deploy, and reloading brings the new one. Never over something being typed.
       */
      if (!broken || typed) return;
      sessionStorage.setItem(KEY, JSON.stringify(reloads.concat(Date.now())));
      location.reload();
    } catch (e) {
      /* Offline, or storage is blocked and nothing would stop a loop: leave the page as it is. */
    } finally {
      running = false;
    }
  }

  window.addEventListener(
    'error',
    function (event) {
      var el = event.target;
      if (el && el.getAttribute && buildFile(el.getAttribute('src') || el.getAttribute('href') || '')) repair();
    },
    true,
  );
  /* Astro's word for a component that couldn't load, and Vite's for a file asked for later. */
  document.addEventListener('astro:hydration-error', repair);
  window.addEventListener('vite:preloadError', repair);
  document.addEventListener(
    'input',
    function () {
      typed = true;
    },
    true,
  );
})();
