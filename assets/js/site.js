/* Freeman Talla · site behaviour
   No third-party code, no network calls, no cookies.
   Everything here is progressive: the page reads fine without it. */
(function () {
  "use strict";

  var root = document.documentElement;
  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  root.classList.add("js");

  // English or French page: the few words this script writes follow the page.
  var FR = (root.getAttribute("lang") || "").slice(0, 2) === "fr";
  var T = function (en, fr) { return FR ? fr : en; };

  // EN | FR switch: remember the choice and stay on the same section.
  $$(".lang-switch a[data-lang]").forEach(function (a) {
    a.addEventListener("click", function (e) {
      try { window.localStorage.setItem("ft-lang", a.getAttribute("data-lang")); } catch (err) { /* storage blocked */ }
      if (location.hash && /^#[A-Za-z][\w-]*$/.test(location.hash)) {
        e.preventDefault();
        window.location.href = a.getAttribute("href") + location.hash;
      }
    });
  });

  /* ------------------------------------------------------------
     Themes: morning · afternoon · evening · auto
     ------------------------------------------------------------ */
  var MODES = ["morning", "afternoon", "evening", "auto"];
  var THEME_COLOR = { morning: "#FFE7CC", afternoon: "#CFE3FF", evening: "#050B1E" };
  // where the sun / moon sits in the sky for each theme (percent of viewport)
  var ORB = { morning: [5, 16], afternoon: [54, 9], evening: [84, 14] };

  function autoTheme() {
    var h = new Date().getHours();
    return h >= 5 && h < 11 ? "morning" : h >= 11 && h < 17 ? "afternoon" : "evening";
  }
  function savedMode() {
    try {
      var m = window.localStorage.getItem("ft-mode");
      return MODES.indexOf(m) > -1 ? m : "auto";
    } catch (e) { return "auto"; }
  }
  var mode = savedMode();

  function applyTheme() {
    var theme = mode === "auto" ? autoTheme() : mode;
    root.setAttribute("data-mode", mode);
    root.setAttribute("data-theme", theme);
    $$(".palette-tray button").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-mode") === mode));
    });
    var meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", THEME_COLOR[theme]);
    var orb = $("#orb");
    if (orb) {
      orb.style.setProperty("--ox", ORB[theme][0] + "%");
      orb.style.setProperty("--oy", ORB[theme][1] + "%");
    }
    // let the orb finish moving before the panel turns to it
    window.setTimeout(aimPanel, 60);
    window.setTimeout(aimPanel, 1700);
  }

  // The little hero solar panel turns to face the sun (or the moon).
  function aimPanel() {
    var panel = $("#hero-panel");
    var orb = $("#orb");
    if (!panel || !orb) return;
    var p = panel.getBoundingClientRect();
    var o = orb.getBoundingClientRect();
    var dx = (o.left + o.width / 2) - (p.left + p.width / 2);
    var dy = (o.top + o.height / 2) - (p.top + p.height / 2);
    var deg = Math.atan2(dx, -dy) * 180 / Math.PI;
    deg = Math.max(-55, Math.min(55, deg));
    panel.style.setProperty("transform", "rotate(" + deg.toFixed(1) + "deg)");
  }

  var paletteWrap = $(".palette");
  var paletteBtn = $("#palette-toggle");
  function setPalette(open) {
    if (!paletteWrap || !paletteBtn) return;
    paletteWrap.classList.toggle("open", open);
    paletteBtn.setAttribute("aria-expanded", String(open));
  }
  if (paletteBtn) {
    paletteBtn.addEventListener("click", function () {
      setPalette(!paletteWrap.classList.contains("open"));
    });
  }
  $$(".palette-tray button").forEach(function (b) {
    b.addEventListener("click", function () {
      var m = b.getAttribute("data-mode");
      if (MODES.indexOf(m) === -1) return;
      mode = m;
      try { window.localStorage.setItem("ft-mode", m); } catch (e) { /* ignore */ }
      applyTheme();
    });
  });
  document.addEventListener("click", function (e) {
    if (paletteWrap && paletteWrap.classList.contains("open") && !paletteWrap.contains(e.target)) setPalette(false);
  });

  applyTheme();
  // auto mode follows the clock
  window.setInterval(function () { if (mode === "auto") applyTheme(); }, 60 * 1000);

  /* Stars for the evening sky */
  (function makeStars() {
    var host = $("#stars");
    if (!host) return;
    var frag = document.createDocumentFragment();
    var nStars = window.matchMedia("(max-width: 860px)").matches ? 28 : 90;
    for (var i = 0; i < nStars; i++) {
      var s = document.createElement("span");
      s.className = "star";
      s.style.setProperty("--x", (Math.random() * 100).toFixed(2) + "%");
      s.style.setProperty("--y", (Math.random() * 70).toFixed(2) + "%");
      s.style.setProperty("--s", (Math.random() * 2 + 1).toFixed(1) + "px");
      s.style.setProperty("--d", (Math.random() * 4 + 2.5).toFixed(1) + "s");
      s.style.setProperty("--delay", (Math.random() * -6).toFixed(1) + "s");
      frag.appendChild(s);
    }
    host.appendChild(frag);
  })();

  /* Gentle parallax for the drifting gold shapes + panel aim on scroll */
  var ticking = false;
  var sky = $(".sky");
  var lightMQ = window.matchMedia("(max-width: 860px), (pointer: coarse)");  // phones & tablets: no parallax
  var heroVisible = true;
  var heroPanel = $("#hero-panel");
  if (heroPanel && "IntersectionObserver" in window) {
    new IntersectionObserver(function (en) { heroVisible = en[0].isIntersecting; }).observe(heroPanel);
  }
  window.addEventListener("scroll", function () {
    if (ticking) return;
    if (lightMQ.matches && !heroVisible) return;   // nothing to do on phones once past the hero
    ticking = true;
    window.requestAnimationFrame(function () {
      if (sky && !reduceMotion.matches && !lightMQ.matches) sky.style.setProperty("--py", String(Math.round(window.scrollY)));
      if (heroVisible) aimPanel();
      ticking = false;
    });
  }, { passive: true });
  window.addEventListener("resize", aimPanel);

  /* ------------------------------------------------------------
     Navigation (mobile)
     ------------------------------------------------------------ */
  var nav = $(".nav");
  var navBtn = $("#nav-toggle");
  function setNav(open) {
    if (!nav || !navBtn) return;
    nav.classList.toggle("open", open);
    navBtn.setAttribute("aria-expanded", String(open));
  }
  if (navBtn) navBtn.addEventListener("click", function () { setNav(!nav.classList.contains("open")); });
  $$("#nav-links a").forEach(function (a) { a.addEventListener("click", function () { setNav(false); }); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { setNav(false); setPalette(false); }
  });

  /* ------------------------------------------------------------
     Projects: rotating 3D ring (flat scroller on small screens)
     ------------------------------------------------------------ */
  var carousel = $("#carousel3d");
  var ring = $("#ring3d");
  var tiles = ring ? $$(".ptile", ring) : [];
  var status = $("#ring-status");
  var dialog = $("#pdialog");
  var pbody = $("#pbody");
  var flatMQ = window.matchMedia("(max-width: 340px)");
  var step = 0;               // unbounded, so the ring never spins backwards to wrap
  var n = tiles.length;
  var angle = n ? 360 / n : 0;
  var radius = 0;
  var autoTimer = null;
  var hovering = false;
  var inView = false;

  function frontIndex() { return ((step % n) + n) % n; }

  function layoutRing() {
    if (!ring || !n) return;
    var flat = flatMQ.matches;
    carousel.classList.toggle("flat", flat);
    if (flat) {
      tiles.forEach(function (t) { t.style.removeProperty("transform"); t.classList.add("is-front"); t.removeAttribute("tabindex"); });
      ring.style.removeProperty("transform");
      return;
    }
    var w = 380; // tile width from the CSS; fixed so the zoomed stage cannot feed back into it
    // neighbours sit edge to edge: no extra gap around the ring
    radius = Math.round((w / 2) / Math.tan(Math.PI / n)) + 6;
    // shrink the whole ring (tiles and spacing together) on smaller screens
    var avail = Math.min(carousel.clientWidth || 9999, document.documentElement.clientWidth);
    var sc = Math.max(.5, Math.min(1, avail / (w * 1.9)));
    carousel.style.setProperty("--s", sc.toFixed(3));
    tiles.forEach(function (t, i) {
      t.style.setProperty("transform", "rotateY(" + (i * angle) + "deg) translateZ(" + radius + "px)");
    });
    updateRing();
  }

  function updateRing() {
    if (!ring || !n || flatMQ.matches) return;
    ring.style.setProperty("transform", "translateZ(" + (-radius) + "px) rotateY(" + (-step * angle) + "deg)");
    var f = frontIndex();
    tiles.forEach(function (t, i) {
      var isFront = i === f;
      t.classList.toggle("is-front", isFront);
      // only the front tile is in the tab order; arrows move the ring
      t.setAttribute("tabindex", isFront ? "0" : "-1");
      t.setAttribute("aria-hidden", isFront ? "false" : "true");
    });
    if (status) {
      var title = $(".ptitle", tiles[f]);
      status.textContent = (f + 1) + T(" of ", " sur ") + n + T(": ", " : ") + (title ? title.textContent : "");
    }
  }

  function go(delta) { step += delta; updateRing(); }

  function goTo(index) {
    var f = frontIndex();
    var d = index - f;
    if (d > n / 2) d -= n;
    if (d < -n / 2) d += n;
    go(d);
  }

  function canAuto() {
    return !reduceMotion.matches && !flatMQ.matches && !hovering && inView && !(dialog && dialog.open) &&
      !(carousel && carousel.contains(document.activeElement));
  }
  function startAuto() {
    stopAuto();
    autoTimer = window.setInterval(function () { if (canAuto()) go(1); }, 4200);
  }
  function stopAuto() { if (autoTimer) window.clearInterval(autoTimer); autoTimer = null; }

  function openProject(tile) {
    if (!dialog || !pbody || typeof dialog.showModal !== "function") return;
    var tpl = $("template.pdetail", tile);
    if (!tpl) return;
    pbody.replaceChildren(tpl.content.cloneNode(true));
    var h = $("h3", pbody);
    if (h) h.id = "pdialog-title";
    $$("img", pbody).forEach(function (img) { img.loading = "lazy"; img.decoding = "async"; });
    dialog.showModal();
    dialog.scrollTop = 0;
  }

  if (ring && n) {
    tiles.forEach(function (t, i) {
      t.addEventListener("click", function () {
        if (flatMQ.matches || i === frontIndex()) openProject(t);
        else goTo(i);
      });
    });
    var prev = $("#ring-prev"), next = $("#ring-next");
    if (prev) prev.addEventListener("click", function () { go(-1); });
    if (next) next.addEventListener("click", function () { go(1); });
    carousel.addEventListener("keydown", function (e) {
      if (flatMQ.matches) return;
      if (e.key === "ArrowRight") { e.preventDefault(); go(1); focusFront(); }
      if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); focusFront(); }
    });
    function focusFront() {
      if (carousel.contains(document.activeElement) && document.activeElement.classList.contains("ptile")) {
        tiles[frontIndex()].focus({ preventScroll: true });
      }
    }
    carousel.addEventListener("pointerenter", function () { hovering = true; });
    carousel.addEventListener("pointerleave", function () { hovering = false; });

    // swipe / drag to turn the ring
    var downX = null;
    var stage = $(".stage", carousel);
    stage.addEventListener("pointerdown", function (e) { downX = e.clientX; });
    stage.addEventListener("pointerup", function (e) {
      if (downX === null || flatMQ.matches) return;
      var dx = e.clientX - downX;
      downX = null;
      if (Math.abs(dx) > 45) go(dx < 0 ? 1 : -1);
    });

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) { inView = entries[0].isIntersecting; }, { threshold: .35 }).observe(carousel);
    } else { inView = true; }

    layoutRing();
    flatMQ.addEventListener("change", layoutRing);
    var rt = null;
    window.addEventListener("resize", function () { window.clearTimeout(rt); rt = window.setTimeout(layoutRing, 150); });
    startAuto();
  }

  if (dialog) {
    var closeBtn = $("#pclose");
    if (closeBtn) closeBtn.addEventListener("click", function () { dialog.close(); });
    dialog.addEventListener("click", function (e) { if (e.target === dialog) dialog.close(); });
    var dc = $("#pdialog-contact");
    if (dc) dc.addEventListener("click", function () { dialog.close(); });
    dialog.addEventListener("close", function () {
      pbody.replaceChildren();
      if (!flatMQ.matches && tiles.length) tiles[frontIndex()].focus({ preventScroll: true });
    });
  }

  /* ------------------------------------------------------------
     Synapse photo slideshow
     ------------------------------------------------------------ */
  (function slideshow() {
    var box = $("#slideshow");
    if (!box) return;
    var slides = $$(".slide", box);
    var dotsHost = $("#slide-dots");
    var pauseBtn = $("#slide-pause");
    var current = 0;
    var timer = null;
    var paused = reduceMotion.matches;
    var dots = slides.map(function (s, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.setAttribute("aria-label", "Photo " + (i + 1) + T(" of ", " sur ") + slides.length);
      b.addEventListener("click", function () { show(i); restart(); });
      dotsHost.appendChild(b);
      // portrait photos are shown whole instead of cropped
      var img = $("img", s);
      var mark = function () { if (img.naturalHeight > img.naturalWidth) s.classList.add("tall"); };
      if (img.complete) mark(); else img.addEventListener("load", mark);
      if (img.getAttribute("height") && +img.getAttribute("height") > +img.getAttribute("width")) s.classList.add("tall");
      return b;
    });
    function show(i) {
      current = (i + slides.length) % slides.length;
      slides.forEach(function (s, k) {
        s.classList.toggle("is-active", k === current);
        s.setAttribute("aria-hidden", String(k !== current));
      });
      dots.forEach(function (d, k) { d.setAttribute("aria-current", String(k === current)); });
      // make sure the next photo is ready before it fades in
      var nextImg = $("img", slides[(current + 1) % slides.length]);
      if (nextImg) nextImg.loading = "eager";
    }
    function restart() {
      if (timer) window.clearInterval(timer);
      timer = paused ? null : window.setInterval(function () { show(current + 1); }, 5200);
    }
    function setPaused(p) {
      paused = p;
      pauseBtn.setAttribute("aria-pressed", String(p));
      pauseBtn.setAttribute("aria-label", p ? T("Play slideshow", "Lancer le diaporama") : T("Pause slideshow", "Mettre le diaporama en pause"));
      restart();
    }
    pauseBtn.addEventListener("click", function () { setPaused(!paused); });
    show(0);
    setPaused(paused);

    // pause the photos while the recap video is playing
    var synBtn = $("#yt-synapse .yt-play");
    if (synBtn) {
      synBtn.addEventListener("click", function () { if (!paused) setPaused(true); });
    }
  })();

  /* ------------------------------------------------------------
     YouTube: nothing loads from YouTube until the visitor asks.
     ------------------------------------------------------------ */
  var YT_ORIGIN = "https://www.youtube-nocookie.com";
  $$(".yt").forEach(function (box) {
    var btn = $(".yt-play", box);
    if (!btn) return;
    // Optional local copy, used if the YouTube video is removed,
    // blocked from embedding, or YouTube can't be reached at all.
    var fb = $("template.yt-fallback", box);
    btn.addEventListener("click", function () {
      var id = box.getAttribute("data-id") || "";
      var card = box.closest(".ptile2");
      var done = false, timer = null, f = null;
      function onMsg(e) {
        if (!f || e.origin !== YT_ORIGIN || e.source !== f.contentWindow || typeof e.data !== "string") return;
        var m;
        try { m = JSON.parse(e.data); } catch (err) { return; }
        if (!m || typeof m !== "object") return;
        if (m.event === "onError") { useFallback(); return; }  // 100/101/150: removed, private or not embeddable
        window.clearTimeout(timer);                             // the player answered, so YouTube is working
      }
      function useFallback() {
        if (done || !fb) return;
        done = true;
        window.clearTimeout(timer);
        window.removeEventListener("message", onMsg);
        var v = fb.content.querySelector("video").cloneNode(true);
        box.replaceChildren(v);
        box.classList.add("playing", "fallback");
        var cap = box.parentNode && $(".yt-caption", box.parentNode);
        if (cap && fb.getAttribute("data-caption")) cap.textContent = fb.getAttribute("data-caption").replace(/&nbsp;/g, "\u00a0");
        var p = v.play();
        if (p && p.catch) p.catch(function () {});
      }
      if (!/^[A-Za-z0-9_-]{11}$/.test(id)) { useFallback(); return; }
      f = document.createElement("iframe");
      f.src = YT_ORIGIN + "/embed/" + encodeURIComponent(id) + "?autoplay=1&rel=0&modestbranding=1&playsinline=1" +
        (fb ? "&enablejsapi=1&origin=" + encodeURIComponent(location.origin) : "");
      f.title = box.getAttribute("data-title") || T("USF Boundless Bulls video about Freeman Talla", "Vidéo USF Boundless Bulls sur Freeman Talla");
      f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      f.referrerPolicy = "strict-origin-when-cross-origin";
      f.setAttribute("sandbox", "allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox");
      if (fb) {
        window.addEventListener("message", onMsg);
        f.addEventListener("load", function () {
          // the same handshake YouTube's own iframe API uses, without loading any YouTube script here
          try { f.contentWindow.postMessage(JSON.stringify({ event: "listening", id: 1, channel: "widget" }), YT_ORIGIN); } catch (err) {}
        });
        timer = window.setTimeout(useFallback, 12000);          // YouTube unreachable or blocked
      }
      box.replaceChildren(f);
      box.classList.add("playing");
      if (card) card.classList.add("playing-wide");
    });
  });

  /* ------------------------------------------------------------
     Back to top: shows once the opening section is out of view.
     ------------------------------------------------------------ */
  (function () {
    var btn = $("#to-top"), hero = $("#top");
    if (!btn || !hero) return;
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) { btn.classList.toggle("show", !en[0].isIntersecting); }).observe(hero);
    } else { btn.classList.add("show"); }
    btn.addEventListener("click", function (e) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: reduceMotion.matches ? "auto" : "smooth" });
      var brand = $(".brand");
      if (brand) brand.focus({ preventScroll: true });
    });
  })();

  /* ------------------------------------------------------------
     Email: the address is never written on the page. It is put
     together only when someone presses the button, and handed
     straight to their mail app (Outlook, Mail, Gmail, ...).
     ------------------------------------------------------------ */
  var EK = [98, 115, 114, 57, 113, 100, 98, 87, 120, 99, 120, 98, 120, 96, 118, 123, 123, 118, 99, 113];
  function openMail(subject) {
    var addr = EK.map(function (c) { return String.fromCharCode(c ^ 23); }).reverse().join("");
    if (!/^[a-z0-9._-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(addr)) return;
    window.location.href = "mailto:" + addr + "?subject=" + encodeURIComponent(subject);
  }
  var emailBtn = $("#email-btn");
  if (emailBtn) {
    emailBtn.addEventListener("click", function () {
      openMail(T("Hello from your website", "Bonjour, depuis votre site"));
    });
  }
  /* Other buttons (support the mission, request a consult) carry their subject line in data-mail. */
  Array.prototype.forEach.call(document.querySelectorAll("button[data-mail]"), function (b) {
    b.addEventListener("click", function () { openMail(b.getAttribute("data-mail")); });
  });

  /* ------------------------------------------------------------
     Giving back: click a stack and its photos burst out of the
     centre into a small gallery.
     ------------------------------------------------------------ */
  (function bursts() {
    var dlg = $("#burst");
    if (!dlg) return;
    var field = $("#burst-field"), title = $("#burst-title"), meta = $("#burst-meta"), text = $("#burst-text");
    var lastBtn = null, figs = [], closing = false;

    // where the photos fly from / back to: the centre of the clicked stack
    function origin() {
      var st = lastBtn ? $(".stack", lastBtn) : null;
      var r = st ? st.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 };
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }
    function toStack(f, i) {
      var o = origin(), r = f.getBoundingClientRect();
      var dx = o.x - (r.left + r.width / 2), dy = o.y - (r.top + r.height / 2);
      var rot = (i % 2 ? 1 : -1) * (6 + i * 3);
      return "translate(" + dx + "px," + dy + "px) scale(.22) rotate(" + rot + "deg)";
    }
    // size photos so they fill the screen without scrolling where possible
    function sizePhotos() {
      var n = figs.length;
      var vw = document.documentElement.clientWidth || innerWidth;
      var vh = document.documentElement.clientHeight || innerHeight;
      var wide = vw > 760;
      field.classList.toggle("narrow", !wide);
      var rows = wide ? (n <= 3 ? 1 : 2) : Math.ceil(n / 2);
      var free = vh - 260;
      var ph = Math.max(150, Math.min(wide ? 440 : 260, free / rows - 50));
      field.style.setProperty("--ph", ph + "px");
    }

    $$(".cluster").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var tpl = $("template", btn);
        if (!tpl) return;
        lastBtn = btn; closing = false;
        dlg.classList.remove("closing");
        var frag = tpl.content.cloneNode(true);
        var t = $(".c-title", btn), m = $(".c-meta", btn);
        title.textContent = t ? t.textContent : "";
        meta.textContent = m ? m.textContent : "";
        text.replaceChildren.apply(text, $$(".c-text > *", frag));
        figs = $$("figure", frag);
        field.replaceChildren.apply(field, figs);
        sizePhotos();
        dlg.showModal();
        if (reduceMotion.matches) return;
        figs.forEach(function (f, i) {
          f.style.setProperty("transition", "none");
          f.style.setProperty("opacity", "0");
          f.style.setProperty("transform", toStack(f, i));
        });
        void field.offsetWidth;
        window.requestAnimationFrame(function () {
          figs.forEach(function (f, i) {
            f.style.removeProperty("transition");
            f.style.setProperty("transition-delay", (i * 60) + "ms");
            f.style.removeProperty("opacity");
            f.style.setProperty("transform", "rotate(" + ((i % 2 ? 1 : -1) * (1 + (i % 3))) + "deg)");
          });
        });
      });
    });

    // tap anywhere (or Esc) and the photos fold back into their stack
    function collapse() {
      if (closing || !dlg.open) return;
      if (reduceMotion.matches) { dlg.close(); return; }
      closing = true;
      dlg.classList.add("closing");
      figs.forEach(function (f, i) {
        f.style.setProperty("transition-delay", ((figs.length - 1 - i) * 40) + "ms");
        f.style.setProperty("transition", "transform .5s cubic-bezier(.5, 0, .75, 0), opacity .45s ease-in");
        f.style.setProperty("transform", toStack(f, i));
        f.style.setProperty("opacity", "0");
      });
      window.setTimeout(function () { dlg.close(); }, 520 + figs.length * 40);
    }
    dlg.addEventListener("click", collapse);
    dlg.addEventListener("cancel", function (e) { e.preventDefault(); collapse(); });
    window.addEventListener("resize", function () { if (dlg.open && !closing) sizePhotos(); });
    dlg.addEventListener("close", function () {
      dlg.classList.remove("closing");
      closing = false;
      field.replaceChildren();
      figs = [];
      if (lastBtn) lastBtn.focus();
    });
  })();

  /* ------------------------------------------------------------
     Life reel: duplicate the photos once for a seamless loop
     ------------------------------------------------------------ */
  (function reel() {
    var track = $("#reel .reel-track");
    if (!track || reduceMotion.matches) return;
    $$(".r-tile", track).forEach(function (fig) {
      var c = fig.cloneNode(true);
      c.setAttribute("aria-hidden", "true");
      var img = $("img", c);
      if (img) img.alt = "";
      track.appendChild(c);
    });
  })();

  /* ------------------------------------------------------------
     Reveal on scroll
     ------------------------------------------------------------ */
  var revealEls = $$(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion.matches) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: .08 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("in"); });
  }

  /* Footer year */
  var y = $("#year");
  if (y) y.textContent = String(new Date().getFullYear());
})();
