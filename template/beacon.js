// Preview visit mark (pawenn d1 preview_visits, /api/v; outreach/TRACKING.md).
// Cloudflare's analytics count every request, bots included. This tells:
//   VIEW  - the page's script ran in a normal browser (not an automated one);
//   HUMAN - the page was visible 5 s or more with at least two real
//           interactions: scroll, mouse move, touch, key or click.
// Link scanners and prefetchers usually run no script, or run it headless
// (navigator.webdriver) and never scroll. The email's code comes in ?m=
// (pawenn /api/r adds it), is kept for the visit and removed from the address.
// Added to previews only by build.mjs; a client's own site has none.
(function () {
  var API = "https://pawenn.com/api/v";
  var m = "";
  try {
    var q = new URLSearchParams(location.search);
    var fromUrl = q.get("m") || "";
    if (/^[a-z0-9]{8,24}$/.test(fromUrl)) {
      sessionStorage.setItem("pw_m", fromUrl);
      q.delete("m");
      var rest = q.toString();
      history.replaceState(null, "", location.pathname + (rest ? "?" + rest : "") + location.hash);
    }
    m = sessionStorage.getItem("pw_m") || "";
  } catch (e) {}
  if (navigator.webdriver) return;
  var p = location.pathname.toLowerCase();

  function send(kind, seconds) {
    var body = JSON.stringify({ p: p, m: m, k: kind, t: Math.round(seconds) });
    try {
      if (navigator.sendBeacon && navigator.sendBeacon(API, body)) return;
    } catch (e) {}
    try {
      fetch(API, { method: "POST", body: body, mode: "no-cors", keepalive: true });
    } catch (e) {}
  }

  var visible = 0;
  var since = document.visibilityState === "visible" ? Date.now() : 0;
  function shown() {
    return (visible + (since ? Date.now() - since : 0)) / 1000;
  }
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") since = Date.now();
    else if (since) { visible += Date.now() - since; since = 0; }
  });

  var kinds = {};
  var count = 0;
  var done = false;
  function check() {
    if (done) return;
    if (count >= 2 && shown() >= 5) {
      done = true;
      send("HUMAN", shown());
      stop();
    }
  }
  function act(e) {
    if (e && e.isTrusted === false) return;
    var k = e.type;
    // One mouse move or scroll burst counts once a second at most.
    var now = Date.now();
    if (kinds[k] && now - kinds[k] < 1000) return;
    kinds[k] = now;
    count++;
    check();
  }
  var events = ["scroll", "pointermove", "touchstart", "keydown", "click", "wheel"];
  for (var i = 0; i < events.length; i++) addEventListener(events[i], act, { passive: true, capture: true });
  var timer = setInterval(check, 1000);
  function stop() {
    clearInterval(timer);
    for (var j = 0; j < events.length; j++) removeEventListener(events[j], act, { capture: true });
  }

  // Count the view only on the visit's first page.
  var seen = false;
  try {
    seen = sessionStorage.getItem("pw_v") === "1";
    sessionStorage.setItem("pw_v", "1");
  } catch (e) {}
  if (!seen) send("VIEW", 0);
})();
