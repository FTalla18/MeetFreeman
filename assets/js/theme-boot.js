/* Runs before first paint so the page opens in the right light (no flash). */
(function () {
  "use strict";
  var root = document.documentElement;
  var mode = "auto";
  try {
    var saved = window.localStorage.getItem("ft-mode");
    if (saved === "morning" || saved === "afternoon" || saved === "evening" || saved === "auto") mode = saved;
  } catch (e) { /* storage blocked: fall back to auto */ }
  var h = new Date().getHours();
  var auto = h >= 5 && h < 11 ? "morning" : h >= 11 && h < 17 ? "afternoon" : "evening";
  root.setAttribute("data-mode", mode);
  root.setAttribute("data-theme", mode === "auto" ? auto : mode);
  root.classList.add("js");

  // Language: on a first visit to the English home page from a browser set to
  // French, open the French page. A choice made with the EN | FR switch is
  // remembered and always wins. index.html (the EN link) never redirects.
  try {
    var choice = null;
    try { choice = window.localStorage.getItem("ft-lang"); } catch (e) { /* storage blocked */ }
    var langs = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""];
    var path = window.location.pathname;
    var onEnHome = /\/$/.test(path);
    if (window.self === window.top && onEnHome && choice !== "en" &&
        (choice === "fr" || /^fr(-|$)/i.test(String(langs[0])))) {
      window.location.replace("fr.html" + window.location.hash);
    }
  } catch (e) { /* never block the page over this */ }

  // Clickjacking guard. GitHub Pages can't send frame-ancestors, so if another
  // site loads this page inside a frame, hide it and try to break out.
  if (window.self !== window.top) {
    root.classList.add("framed");
    try { window.top.location.replace(window.self.location.href); } catch (e) { /* blocked: stay hidden */ }
  }
})();
