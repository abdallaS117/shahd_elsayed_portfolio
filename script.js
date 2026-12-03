// Shahd Elsayed — portfolio interactions
(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var palette = ["#B8325E", "#D86C93", "#F4B6C8", "#9C86E0", "#C9B8F0"];
  var heartPalette = ["#F4B6C8", "#FF8FB1", "#FFD3DF", "#E2D8FF", "#FF6F9C"];

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function rand(a, b) { return a + Math.random() * (b - a); }

  /* ---------- Footer year ---------- */
  var year = $("#year");
  if (year) year.textContent = String(new Date().getFullYear());

  /* ---------- Particles (sparkles + hearts) ---------- */
  var liveParticles = 0;
  function burst(x, y, kind, count, spread, upward) {
    for (var i = 0; i < count; i++) {
      if (liveParticles > 60) return;
      var p = document.createElement("span");
      p.className = "particle " + kind;
      p.style.left = x + "px";
      p.style.top = y + "px";
      var size = kind === "heart" ? rand(12, 20) : rand(6, 11);
      var colors = kind === "heart" ? heartPalette : palette;
      var angle = upward ? rand(-Math.PI * 0.95, -Math.PI * 0.05) : rand(0, Math.PI * 2);
      var dist = rand(spread * 0.4, spread);
      p.style.setProperty("--size", size + "px");
      p.style.setProperty("--dx", Math.cos(angle) * dist + "px");
      p.style.setProperty("--dy", (upward ? Math.sin(angle) * dist : Math.abs(Math.sin(angle)) * dist + 12) + "px");
      p.style.setProperty("--spin", rand(-180, 180) + "deg");
      p.style.setProperty("--life", rand(0.7, 1.1) + "s");
      p.style.setProperty("--c", colors[Math.floor(Math.random() * colors.length)]);
      liveParticles++;
      p.addEventListener("animationend", function () { this.remove(); liveParticles--; });
      document.body.appendChild(p);
    }
  }

  /* ---------- Copy email (with a little heart burst) ---------- */
  var copyBtn = $(".copy-btn");
  var status = $(".copy-status");
  if (copyBtn) {
    copyBtn.addEventListener("click", function () {
      var text = copyBtn.getAttribute("data-copy");
      var done = function () {
        copyBtn.textContent = "Email copied";
        copyBtn.classList.add("is-done");
        if (status) status.textContent = "Email address copied to clipboard";
        if (!reduce) {
          var r = copyBtn.getBoundingClientRect();
          burst(r.left + r.width / 2, r.top + r.height / 2, "heart", 14, 110, true);
        }
        clearTimeout(copyBtn._t);
        copyBtn._t = setTimeout(function () {
          copyBtn.textContent = "Copy email";
          copyBtn.classList.remove("is-done");
          if (status) status.textContent = "";
        }, 2200);
      };
      var fallback = function () {
        var ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        try { if (document.execCommand("copy")) done(); } catch (e) { /* ignore */ }
        document.body.removeChild(ta);
      };
      try {
        if (navigator.clipboard && window.isSecureContext) {
          navigator.clipboard.writeText(text).then(done, fallback);
        } else {
          fallback();
        }
      } catch (e) { fallback(); }
    });
  }

  /* ---------- Toolbar: active section + sliding pill ---------- */
  var links = $$(".toolbar a");
  var pill = $(".toolbar-pill");
  var activeLink = null;
  function movePill() {
    if (!pill) return;
    if (!activeLink) { pill.style.opacity = "0"; return; }
    pill.style.opacity = "1";
    pill.style.width = activeLink.offsetWidth + "px";
    pill.style.transform = "translateX(" + activeLink.offsetLeft + "px)";
  }
  function setActive(id) {
    activeLink = null;
    links.forEach(function (a) {
      var on = a.getAttribute("href") === "#" + id;
      a.classList.toggle("is-active", on);
      if (on) { a.setAttribute("aria-current", "true"); activeLink = a; }
      else a.removeAttribute("aria-current");
    });
    movePill();
  }
  if ("IntersectionObserver" in window && links.length) {
    var navObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) setActive(entry.target.id === "top" ? null : entry.target.id);
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    ["top", "work", "about", "skills", "process", "contact"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) navObserver.observe(el);
    });
    window.addEventListener("resize", movePill);
  }

  /* ---------- Reading progress ---------- */
  var bar = $(".progress span");
  if (bar) {
    var ticking = false;
    var updateBar = function () {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = "scaleX(" + (max > 0 ? Math.min(1, window.scrollY / max) : 0) + ")";
      ticking = false;
    };
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; requestAnimationFrame(updateBar); }
    }, { passive: true });
    updateBar();
  }

  /* ---------- Hero name: one span per letter ---------- */
  var heroName = $(".hero-name");
  if (heroName) {
    var full = heroName.textContent.trim();
    var n = 0;
    heroName.setAttribute("aria-label", full);
    heroName.innerHTML = full.split(/\s+/).map(function (word) {
      return '<span class="word" aria-hidden="true">' + word.split("").map(function (c) {
        return '<span class="ch" style="--i:' + (n++) + '">' + c + "</span>";
      }).join("") + "</span>";
    }).join(" ");
  }

  /* ---------- Typed role, like editing a text layer ---------- */
  var typed = $(".typed");
  if (typed && !reduce) {
    var phrases = JSON.parse(typed.getAttribute("data-phrases"));
    var p = 0, i = phrases[0].length, deleting = true;
    var tick = function () {
      var word = phrases[p];
      if (deleting) {
        i--;
        typed.textContent = word.slice(0, i);
        if (i === 0) { deleting = false; p = (p + 1) % phrases.length; return setTimeout(tick, 320); }
        return setTimeout(tick, 38);
      }
      i++;
      typed.textContent = phrases[p].slice(0, i);
      if (i === phrases[p].length) { deleting = true; return setTimeout(tick, 2200); }
      return setTimeout(tick, 80);
    };
    setTimeout(tick, 3400);
  }

  /* ---------- Ribbons: fill and loop ---------- */
  $$(".ribbon-track").forEach(function (track, idx) {
    var original = track.innerHTML;
    var guard = 0;
    while (track.scrollWidth < window.innerWidth * 1.25 && guard++ < 8) track.innerHTML += original;
    track.innerHTML += track.innerHTML;
    track.style.setProperty("--dur", (track.scrollWidth / 2 / (idx ? 38 : 46)) + "s");
    if (!reduce) track.classList.add("is-ready");
  });

  /* ---------- Scroll reveals ---------- */
  if (!reduce && "IntersectionObserver" in window) {
    var splitTargets = $$(".section-head h2, .about-summary h2, .contact h2");
    splitTargets.forEach(function (h) {
      var words = h.textContent.trim().split(/\s+/);
      h.setAttribute("aria-label", h.textContent.trim());
      h.innerHTML = words.map(function (w, k) {
        return '<span class="w" aria-hidden="true"><span style="--i:' + k + '">' + w + "</span></span>";
      }).join(" ");
      h.classList.add("split");
    });

    var revealTargets = $$(".project-frame, .board, .tools h3");
    var staggerTargets = $$(".section-head, .project-info, .about-summary, .journey, .stickies, .tool-list, .flow, .contact-inner");
    revealTargets.forEach(function (el) { el.setAttribute("data-reveal", ""); });
    staggerTargets.forEach(function (el) {
      el.setAttribute("data-stagger", "");
      Array.prototype.forEach.call(el.children, function (c, k) { c.style.setProperty("--i", k); });
    });

    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var t = entry.target;
        t.classList.add("is-in");
        revealObserver.unobserve(t);
        var count = t.children ? t.children.length : 1;
        setTimeout(function () { t.classList.add("is-done"); }, count * 80 + 1000);
        if (t.classList.contains("flow")) setTimeout(playFlow, count * 80 + 600);
      });
    }, { rootMargin: "0px 0px -10% 0px", threshold: 0.06 });
    splitTargets.concat(revealTargets, staggerTargets).forEach(function (el) { revealObserver.observe(el); });
  }

  /* ---------- Play the flow ---------- */
  var flow = $(".flow");
  var playBtn = $(".play-btn");
  var playing = false;
  function playFlow() {
    if (!flow || playing) return;
    playing = true;
    var nodes = $$(".flow li");
    var step = reduce ? 250 : 480;
    if (playBtn) { playBtn.disabled = true; playBtn.querySelector("span").textContent = "Playing"; }
    nodes.forEach(function (node) { node.classList.remove("is-on", "is-visited"); });
    nodes.forEach(function (node, k) {
      setTimeout(function () {
        nodes.forEach(function (m) { m.classList.remove("is-on"); });
        node.classList.add("is-on", "is-visited");
      }, k * step);
    });
    setTimeout(function () { flow.classList.add("is-looping"); }, nodes.length * step);
    setTimeout(function () {
      nodes.forEach(function (node) { node.classList.remove("is-on", "is-visited"); });
      flow.classList.remove("is-looping");
      playing = false;
      if (playBtn) { playBtn.disabled = false; playBtn.querySelector("span").textContent = "Play the flow"; }
    }, nodes.length * step + 2000);
  }
  if (playBtn) playBtn.addEventListener("click", playFlow);

  /* ---------- Desktop-only touches ---------- */
  if (finePointer && !reduce) {
    // magnetic buttons
    $$(".btn, .copy-btn, .play-btn").forEach(function (b) {
      b.addEventListener("pointermove", function (e) {
        var r = b.getBoundingClientRect();
        var mx = (e.clientX - r.left - r.width / 2) * 0.22;
        var my = (e.clientY - r.top - r.height / 2) * 0.35;
        b.style.transform = "translate(" + mx + "px," + my + "px)";
      });
      b.addEventListener("pointerleave", function () { b.style.transform = ""; });
    });

    // project frames tilt and the "Open case study" pill follows the mouse
    $$(".project-frame").forEach(function (f) {
      var box = $(".frame-box", f);
      f.addEventListener("pointermove", function (e) {
        var r = box.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        box.style.setProperty("--ry", (px * 5).toFixed(2) + "deg");
        box.style.setProperty("--rx", (-py * 5).toFixed(2) + "deg");
        box.style.setProperty("--px", (e.clientX - r.left) + "px");
        box.style.setProperty("--py", (e.clientY - r.top) + "px");
      });
      f.addEventListener("pointerleave", function () {
        box.style.setProperty("--rx", "0deg");
        box.style.setProperty("--ry", "0deg");
      });
    });

    // draggable sticky notes + "Tidy up"
    var tidy = $(".tidy-btn");
    var z = 10;
    $$(".stickies li").forEach(function (li) {
      var sx = 0, sy = 0, ox = 0, oy = 0, dragging = false;
      li.addEventListener("pointerdown", function (e) {
        if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
        if (e.button !== 0) return;
        e.preventDefault();
        dragging = true;
        li.setPointerCapture(e.pointerId);
        ox = parseFloat(li.style.getPropertyValue("--dx")) || 0;
        oy = parseFloat(li.style.getPropertyValue("--dy")) || 0;
        sx = e.clientX; sy = e.clientY;
        li.style.zIndex = String(++z);
        li.classList.add("is-dragging");
      });
      li.addEventListener("pointermove", function (e) {
        if (!dragging) return;
        li.style.setProperty("--dx", (ox + e.clientX - sx) + "px");
        li.style.setProperty("--dy", (oy + e.clientY - sy) + "px");
      });
      var end = function () {
        if (!dragging) return;
        dragging = false;
        li.classList.remove("is-dragging");
        if (tidy) tidy.hidden = false;
      };
      li.addEventListener("pointerup", end);
      li.addEventListener("pointercancel", end);
    });
    if (tidy) {
      tidy.addEventListener("click", function () {
        $$(".stickies li").forEach(function (li) {
          li.style.removeProperty("--dx");
          li.style.removeProperty("--dy");
          li.style.zIndex = "";
        });
        tidy.hidden = true;
      });
    }
  }

  /* ---------- The butterfly ---------- */
  var bf = $(".butterfly");
  if (bf && !reduce) {
    bf.hidden = false;
    var W = window.innerWidth, H = window.innerHeight;
    var x = -60, y = H * 0.55, tx = W * 0.6, ty = H * 0.35;
    var tilt = 0, mode = "wander", lastPointer = 0, wanderAt = 0, lastSpark = 0, fast = null;

    var pickWander = function () {
      tx = rand(60, Math.max(120, W - 60));
      ty = rand(90, Math.max(150, H - 140));
      wanderAt = performance.now();
    };
    var setFlap = function (isFast) {
      if (fast === isFast) return;
      fast = isFast;
      bf.style.setProperty("--flap", isFast ? "0.16s" : "1.1s");
    };

    window.addEventListener("resize", function () { W = window.innerWidth; H = window.innerHeight; });
    window.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse") return;
      tx = e.clientX + 30;
      ty = e.clientY + 26;
      lastPointer = performance.now();
      mode = "follow";
    }, { passive: true });
    document.documentElement.addEventListener("mouseleave", function () { mode = "wander"; pickWander(); });
    window.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse") return;
      tx = e.clientX;
      ty = e.clientY - 46;
      lastPointer = performance.now();
      mode = "visit";
    }, { passive: true });

    var frame = function (now) {
      if (mode === "wander" && (Math.hypot(tx - x, ty - y) < 30 || now - wanderAt > 5200)) pickWander();
      if (mode === "visit" && now - lastPointer > 3500) { mode = "wander"; pickWander(); }

      var ease = mode === "follow" ? 0.075 : mode === "visit" ? 0.05 : 0.02;
      var dx = (tx - x) * ease;
      var dy = (ty - y) * ease;
      x += dx;
      y += dy;

      var speed = Math.hypot(dx, dy);
      if (fast === null || (fast && speed < 0.25) || (!fast && speed > 0.8)) setFlap(speed > 0.5);

      var targetTilt = Math.max(-35, Math.min(35, dx * 6));
      tilt += (targetTilt - tilt) * 0.12;
      var bob = Math.sin(now / 170) * (speed > 0.4 ? 3 : 1.5);

      bf.style.transform = "translate3d(" + (x - 28).toFixed(1) + "px," + (y - 22 + bob).toFixed(1) + "px,0) rotate(" + tilt.toFixed(1) + "deg)";

      if (speed > 2.2 && now - lastSpark > 55) {
        lastSpark = now;
        burst(x - dx * 4, y + 6, "spark", 1, 18, false);
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
})();
