/* ============================================================
   PATCHWELL — interactions
   Vanilla JS, zero dependencies. Clean, readable, no obfuscation.
   Fast, accessible, reduced-motion aware.
   ============================================================ */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Year ---------- */
  var yearEl = document.querySelector("[data-year]");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- Nav: border/shadow on scroll ---------- */
  var nav = document.querySelector("[data-nav]");
  if (nav) {
    var onScroll = function () {
      if (window.scrollY > 8) nav.setAttribute("data-scrolled", "");
      else nav.removeAttribute("data-scrolled");
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* ---------- Mobile menu ---------- */
  var toggle = document.querySelector("[data-nav-toggle]");
  var mobile = document.querySelector("[data-nav-mobile]");
  if (toggle && mobile) {
    var setMenu = function (open) {
      toggle.setAttribute("aria-expanded", String(open));
      if (open) {
        mobile.hidden = false;
        mobile.setAttribute("data-open", "");
        toggle.setAttribute("aria-label", "Close menu");
      } else {
        mobile.removeAttribute("data-open");
        toggle.setAttribute("aria-label", "Open menu");
        mobile.hidden = true;
      }
    };
    toggle.addEventListener("click", function () {
      setMenu(toggle.getAttribute("aria-expanded") !== "true");
    });
    mobile.addEventListener("click", function (e) {
      if (e.target.closest("a")) setMenu(false);
    });
    window.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
        setMenu(false); toggle.focus();
      }
    });
  }

  /* ---------- Accordion (KB + FAQ) ---------- */
  document.querySelectorAll("[data-kb-item]").forEach(function (item) {
    var head = item.querySelector(".kb__head");
    if (!head) return;
    head.addEventListener("click", function () {
      var open = item.hasAttribute("data-open");
      item.toggleAttribute("data-open", !open);
      head.setAttribute("aria-expanded", String(!open));
    });
  });

  /* ---------- Scroll reveals (visible by default, enhanced) ---------- */
  var revealEls = document.querySelectorAll("[data-reveal]");
  var revealAll = function () {
    revealEls.forEach(function (el) { el.classList.add("is-in"); });
  };
  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealAll();
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        var sibs = Array.prototype.slice.call(
          el.parentElement ? el.parentElement.querySelectorAll(":scope > [data-reveal]") : [el]
        );
        var idx = sibs.indexOf(el);
        el.style.transitionDelay = (idx > 0 ? Math.min(idx * 70, 280) : 0) + "ms";
        el.classList.add("is-in");
        io.unobserve(el);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    revealEls.forEach(function (el) { io.observe(el); });

    // Hard safety net: nothing may stay hidden (headless renderers / crawlers
    // never fire IntersectionObserver — reveal everything after a grace period).
    setTimeout(revealAll, 1800);
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "visible") revealAll();
    });
  }

  /* ---------- Contact form -> mailto compose ---------- */
  var form = document.querySelector("[data-form]");
  if (form) {
    var hint = form.querySelector("[data-form-hint]");
    var defaultHint = hint ? hint.textContent : "";
    var topicToInbox = {
      "Windows Fix subscription": "fixes@patchwell.com",
      "Buying Windows licenses": "licenses@patchwell.com",
      "Selling Windows licenses": "licenses@patchwell.com",
      "Managed / multi-site plan": "hello@patchwell.com",
      "Something else": "hello@patchwell.com"
    };

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!form.checkValidity()) {
        form.reportValidity();
        if (hint) { hint.textContent = "Please complete the required fields."; hint.setAttribute("data-state", "error"); }
        return;
      }
      var data = new FormData(form);
      var name = (data.get("name") || "").toString().trim();
      var company = (data.get("company") || "").toString().trim();
      var email = (data.get("email") || "").toString().trim();
      var topic = (data.get("topic") || "Something else").toString();
      var seats = (data.get("seats") || "").toString().trim();
      var message = (data.get("message") || "").toString().trim();

      var inbox = topicToInbox[topic] || "hello@patchwell.com";
      var subject = "[" + topic + "] enquiry — " + (company || name);
      var lines = [
        "Hello Patchwell,", "", message, "", "—",
        "Name:    " + name,
        "Company: " + company,
        "Email:   " + email,
        "Topic:   " + topic
      ];
      if (seats) lines.push("Size:    " + seats);
      lines.push("", "Sent from patchwell.com");

      var href = "mailto:" + inbox +
        "?subject=" + encodeURIComponent(subject) +
        "&body=" + encodeURIComponent(lines.join("\n"));

      if (hint) {
        hint.textContent = "Opening your email app to " + inbox + " — press send to finish.";
        hint.setAttribute("data-state", "ok");
      }
      window.location.href = href;
      setTimeout(function () {
        if (hint) { hint.textContent = defaultHint; hint.removeAttribute("data-state"); }
      }, 9000);
    });

    form.addEventListener("input", function () {
      if (hint && hint.getAttribute("data-state") === "error") {
        hint.textContent = defaultHint; hint.removeAttribute("data-state");
      }
    });
  }

  /* ---------- Hero uptime pulse (EKG-style heartbeat on canvas) ---------- */
  var canvas = document.querySelector("[data-pulse]");
  if (canvas && canvas.getContext) {
    var ctx = canvas.getContext("2d");
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = 0, H = 0;

    var GREEN = "oklch(0.60 0.145 159)";
    var GREEN_DEEP = "oklch(0.44 0.12 162)";

    function resize() {
      var r = canvas.getBoundingClientRect();
      W = Math.max(r.width, 1); H = Math.max(r.height, 1);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    if ("ResizeObserver" in window) new ResizeObserver(resize).observe(canvas);
    else window.addEventListener("resize", resize);

    // One heartbeat complex as a function of local phase p in [0,1)
    function beat(p) {
      var up   = Math.exp(-Math.pow((p - 0.50) / 0.018, 2));       // tall R spike
      var down = Math.exp(-Math.pow((p - 0.55) / 0.014, 2)) * 0.45; // S dip
      var twav = Math.exp(-Math.pow((p - 0.70) / 0.05, 2)) * 0.22;  // T wave
      var pwav = Math.exp(-Math.pow((p - 0.34) / 0.04, 2)) * 0.12;  // P wave
      return up - down + twav + pwav;
    }

    function yAt(x, scroll) {
      var L = W * 0.42;                 // wavelength (px per beat)
      var p = (((x + scroll) % L) + L) % L / L;
      var amp = H * 0.30;
      return H * 0.52 - beat(p) * amp;
    }

    function draw(scroll) {
      ctx.clearRect(0, 0, W, H);
      var steps = Math.max(60, Math.floor(W / 4));

      // glow underlay
      ctx.beginPath();
      for (var i = 0; i <= steps; i++) {
        var x = (i / steps) * W, y = yAt(x, scroll);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.lineJoin = "round"; ctx.lineCap = "round";
      ctx.strokeStyle = GREEN; ctx.globalAlpha = 0.16; ctx.lineWidth = 8; ctx.stroke();

      // crisp trace
      ctx.globalAlpha = 1; ctx.lineWidth = 2.25; ctx.strokeStyle = GREEN_DEEP; ctx.stroke();

      // leading dot at the most recent R-peak on screen
      var headX = W * 0.82, headY = yAt(headX, scroll);
      ctx.fillStyle = GREEN;
      ctx.beginPath(); ctx.arc(headX, headY, 3.4, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.22;
      ctx.beginPath(); ctx.arc(headX, headY, 8, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }

    var running = true, start = performance.now();
    function frame(now) {
      if (!running) return;
      var scroll = ((now - start) / 1000) * (W * 0.13); // px/sec
      draw(scroll);
      requestAnimationFrame(frame);
    }

    if (reduceMotion) {
      draw(W * 0.20); // one static frame with a visible beat
    } else {
      if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (entries) {
          entries.forEach(function (en) {
            if (en.isIntersecting) { if (!running) { running = true; requestAnimationFrame(frame); } }
            else running = false;
          });
        }, { threshold: 0.05 }).observe(canvas);
      }
      requestAnimationFrame(frame);
    }

    // subtle live uptime readout
    var uptimeNum = document.querySelector("[data-uptime-num]");
    if (uptimeNum && !reduceMotion) {
      setInterval(function () {
        uptimeNum.textContent = (99.93 + Math.random() * 0.06).toFixed(2) + "%";
      }, 3200);
    }
  }
})();
