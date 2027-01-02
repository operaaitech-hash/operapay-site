// Opera Pay site script: motion, mobile menu and the enquiry form. No tracking, no cookies.

// Motion, the same as operasolutions.tech: one passive scroll listener moves every parallax layer (transform only),
// the hero waves drift in three layers, and sections below the fold rise in as they reach the screen. Nothing moves
// when the visitor prefers reduced motion.
(function () {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var layers = [];
  document.querySelectorAll("[data-parallax]").forEach(function (el) { layers.push({ el: el, box: el.parentElement, shift: +el.getAttribute("data-parallax"), rel: false }); });
  document.querySelectorAll(".waves .wl[data-px]").forEach(function (el) { layers.push({ el: el, box: el.parentElement, shift: +el.getAttribute("data-px"), rel: true }); });
  var frame = 0;
  function update() {
    frame = 0;
    var vh = innerHeight, writes = [];
    layers.forEach(function (l) {
      var r = l.box.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;
      var prog = Math.max(-1, Math.min(1, (vh / 2 - (r.top + r.height / 2)) / ((vh + r.height) / 2)));
      writes.push([l.el, prog * (l.rel ? l.shift * r.height : l.shift)]);
    });
    writes.forEach(function (w) { w[0].style.transform = "translate3d(0," + w[1].toFixed(1) + "px,0)"; });
  }
  function schedule() { if (!frame) frame = requestAnimationFrame(update); }
  if (layers.length) { addEventListener("scroll", schedule, { passive: true }); addEventListener("resize", schedule, { passive: true }); update(); }

  if (!("IntersectionObserver" in window)) return;
  var items = document.querySelectorAll("main > section:not(.hero-home):not(.page-hero) .shell > *, main > section:not(.hero-home):not(.page-hero) .grid > *, main .card, .site-footer .shell > *");
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
  }, { rootMargin: "0px 0px -8% 0px" });
  var vh = innerHeight;
  items.forEach(function (el) {
    if (el.getBoundingClientRect().top < vh) return; // already on screen: never hide it
    var sib = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
    el.classList.add("rv"); el.style.transitionDelay = Math.min(sib, 5) * 70 + "ms";
    io.observe(el);
  });
})();
(function () {
  var btn = document.querySelector(".menu-btn"), nav = document.getElementById("nav");
  if (btn && nav) {
    btn.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      document.documentElement.classList.toggle("menu-open", open);
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      btn.textContent = open ? "Close" : "Menu";
    });
    nav.addEventListener("click", function (ev) {
      if (ev.target.closest("a")) { nav.classList.remove("open"); document.documentElement.classList.remove("menu-open"); btn.setAttribute("aria-expanded", "false"); btn.textContent = "Menu"; }
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && nav.classList.contains("open")) { nav.classList.remove("open"); document.documentElement.classList.remove("menu-open"); btn.setAttribute("aria-expanded", "false"); btn.textContent = "Menu"; btn.focus(); }
    });
  }

  var form = document.getElementById("enquiry");
  if (!form) return;
  var status = document.getElementById("form-status");

  function say(text, bad) {
    status.hidden = false;
    status.textContent = text;
    status.classList.toggle("bad", !!bad);
  }
  function check(el) {
    var ok = el.checkValidity();
    if (ok && el.type === "email") ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(el.value.trim());
    el.setAttribute("aria-invalid", ok ? "false" : "true");
    return ok;
  }
  form.querySelectorAll("[required]").forEach(function (el) {
    el.addEventListener("blur", function () { check(el); });
    el.addEventListener("input", function () { if (el.getAttribute("aria-invalid") === "true") check(el); });
  });

  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var firstBad = null;
    form.querySelectorAll("[required]").forEach(function (el) { if (!check(el) && !firstBad) firstBad = el; });
    if (firstBad) { firstBad.focus(); say("Please complete the highlighted fields.", true); return; }

    var fd = new FormData(form), data = {};
    fd.forEach(function (v, k) {
      if (k === "services") { (data.services = data.services || []).push(v); } else { data[k] = String(v).trim(); }
    });
    // A filled trap field or an instant submit is a bot: pretend it worked.
    if (data.company_fax) { form.reset(); say("Thank you. Your enquiry has been received."); return; }
    delete data.company_fax;
    data.page = location.href;
    if (data.services) data.services = data.services.join(", ");
    data._subject = "Website enquiry: " + data.company;
    data._template = "table";
    data._captcha = "false";

    var endpoint = form.getAttribute("data-endpoint");
    if (!endpoint) {
      // No endpoint configured: open the visitor's own email with the details filled in.
      var lines = ["Name: " + data.name, "Email: " + data.email, "Company: " + data.company, "Job title: " + (data.job_title || ""),
        "Website: " + (data.website || ""), "Industry: " + data.industry, "Country of incorporation: " + data.country,
        "Services: " + (data.services || ""), "Monthly volume: " + (data.monthly_volume || ""),
        "Currencies: " + (data.currencies || ""), "", data.message || ""];
      location.href = "mailto:" + form.getAttribute("data-mailto") + "?subject=" + encodeURIComponent("Enquiry from " + data.company) + "&body=" + encodeURIComponent(lines.join("\n"));
      say("Your email application should now open with your enquiry filled in. If it does not, please write to " + form.getAttribute("data-mailto") + ".");
      return;
    }
    var submit = form.querySelector("[type=submit]");
    submit.disabled = true;
    say("Sending your enquiry.");
    fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" }, body: JSON.stringify(data) })
      .then(function (r) { if (!r.ok) throw new Error(String(r.status)); })
      .then(function () { form.reset(); say("Thank you. Your enquiry has been received and we will reply by email."); })
      .catch(function () { say("Sorry, that did not send. Please try again, or write to " + form.getAttribute("data-mailto") + ".", true); })
      .then(function () { submit.disabled = false; });
  });
})();

// Floating call button: shows once the hero is passed, hides over the closing call to action, the footer and the form.
(function () {
  var b = document.querySelector(".float-cta");
  if (!b || document.getElementById("enquiry")) return;
  b.hidden = false;
  var stop = document.querySelectorAll(".cta, .site-footer, .hero-home .btn-row, #finder");
  function tick() {
    var block = false;
    stop.forEach(function (el) { var r = el.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) block = true; });
    b.classList.toggle("on", scrollY > innerHeight * 0.7 && !block);
  }
  addEventListener("scroll", tick, { passive: true }); addEventListener("resize", tick, { passive: true }); tick();
})();

// Route finder: three answers give the kind of provider we would start with, and a prefilled enquiry.
(function () {
  var f = document.getElementById("route-finder");
  if (!f) return;
  var d = JSON.parse(f.getAttribute("data-finder")), out = document.getElementById("finder-out");
  var where = { uk: "authorised in the UK", eu: "licensed in Europe", gulf: "licensed in the UAE", "else": "that onboard businesses from your jurisdiction" };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  f.addEventListener("change", function () {
    var v = {}; ["sector", "region", "need"].forEach(function (k) { var x = f.querySelector('input[name="' + k + '"]:checked'); v[k] = x && x.value; });
    if (!v.sector || !v.region || !v.need) {
      var left = ["sector", "region", "need"].filter(function (k) { return !v[k]; }).length;
      out.innerHTML = '<p class="muted">' + left + (left === 1 ? " more answer" : " more answers") + " to see where we would start.</p>"; return;
    }
    var n = d.needs[v.need], s = d.sectors[v.sector];
    var who = v.sector === "private" ? "clients like you" : (v.sector === "other" ? "businesses like yours" : s.label.toLowerCase().replace("igaming", "iGaming").replace("cfd", "CFD") + " businesses");
    var q = "?industry=" + encodeURIComponent(s.form) + "&service=" + encodeURIComponent(n.service) + "&region=" + encodeURIComponent(d.regions[v.region]);
    var book = f.getAttribute("data-book"), toForm = book.charAt(0) === "/";
    out.innerHTML = "<h3>We would start with <em>" + esc(n.types) + "</em></h3>" +
      "<p>Specifically, firms " + esc(where[v.region]) + " whose appetite covers " + esc(who) + ". That is a short list, and we know where to look.</p>" +
      '<div class="btn-row"><a class="btn btn-primary" href="' + esc(toForm ? "/contact/" + q : book) + '">Talk to us about this <span class="arrow" aria-hidden="true">&rarr;</span></a>' +
      '<a class="btn btn-ghost" href="/solutions/' + esc(n.slug) + '/">' + esc(n.page) + "</a></div>" +
      '<p class="small">A starting point, not advice or an offer. Every provider makes its own decision.</p>';
    out.classList.remove("pop"); void out.offsetWidth; out.classList.add("pop");
  });
})();

// Enquiry form: prefill from the route finder (sector, service and region only; never personal data).
(function () {
  var form = document.getElementById("enquiry");
  if (!form || !location.search) return;
  var p = new URLSearchParams(location.search);
  var ind = p.get("industry"), svc = p.get("service"), reg = p.get("region");
  if (ind) { var sel = form.querySelector("#f-industry"); Array.prototype.forEach.call(sel.options, function (o) { if (o.text === ind) sel.value = o.value || o.text; }); }
  if (svc) form.querySelectorAll('input[name="services"]').forEach(function (c) { if (c.value === svc) c.checked = true; });
  if (reg) { var m = form.querySelector("#f-more"); if (m && !m.value) m.value = "Where we operate: " + reg + "\n"; if (reg === "United Kingdom") { var c = form.querySelector("#f-country"); if (c && !c.value) c.value = "United Kingdom"; } }
})();

// Motion layer v9: header progress, hero light, magnetic buttons, card spotlights, word-by-word headings,
// the How it works rail and the network diagram. One rAF per frame; nothing runs with reduced motion.
(function () {
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  var root = document.documentElement, header = document.querySelector(".site-header");
  var steps = document.querySelector(".steps"), stepItems = steps ? steps.querySelectorAll("li") : [];
  var raf = 0;
  function onScroll() {
    raf = 0;
    var max = root.scrollHeight - innerHeight;
    root.style.setProperty("--sp", max > 0 ? (scrollY / max).toFixed(4) : 0);
    if (header) header.classList.toggle("scrolled", scrollY > 8);
    if (steps) {
      var r = steps.getBoundingClientRect();
      var p = Math.max(0, Math.min(1, (innerHeight * 0.85 - r.top) / (r.height + innerHeight * 0.35)));
      if (reduce) p = 1;
      steps.style.setProperty("--p", p.toFixed(3));
      stepItems.forEach(function (li, i) { li.classList.toggle("lit", p >= (i + 0.5) / stepItems.length - 0.08); });
    }
  }
  addEventListener("scroll", function () { if (!raf) raf = requestAnimationFrame(onScroll); }, { passive: true });
  addEventListener("resize", function () { if (!raf) raf = requestAnimationFrame(onScroll); }, { passive: true });
  onScroll();

  // Network diagram: draw the lines when it arrives; hovering a card lights its line
  var nw = document.querySelector(".nw");
  if (nw) {
    if (reduce || !("IntersectionObserver" in window)) nw.classList.add("drawn");
    else { var o = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { nw.classList.add("drawn"); o.disconnect(); } }, { threshold: 0.3 }); o.observe(nw); }
    if (reduce) nw.querySelectorAll("animateMotion").forEach(function (a) { a.parentNode.remove(); });
    document.querySelectorAll(".net-cards .item").forEach(function (c) {
      var n = c.getAttribute("data-node");
      c.addEventListener("pointerenter", function () { nw.setAttribute("data-hot", n); c.classList.add("hot"); });
      c.addEventListener("pointerleave", function () { nw.removeAttribute("data-hot"); c.classList.remove("hot"); });
    });
    nw.querySelectorAll(".nw-node, .nw-label").forEach(function (g) {
      var n = g.getAttribute("data-node"), card = document.querySelector('.net-cards .item[data-node="' + n + '"]');
      g.addEventListener("pointerenter", function () { nw.setAttribute("data-hot", n); if (card) card.classList.add("hot"); });
      g.addEventListener("pointerleave", function () { nw.removeAttribute("data-hot"); if (card) card.classList.remove("hot"); });
    });
  }
  if (reduce) return;

  // Headings below the fold rise in word by word (screen readers get the plain text)
  if ("IntersectionObserver" in window) {
    var heads = Array.prototype.filter.call(document.querySelectorAll("main .h2"), function (h) { return h.getBoundingClientRect().top > innerHeight && !h.closest(".finder-out"); });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("words-in"); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -10% 0px" });
    heads.forEach(function (h) {
      h.setAttribute("aria-label", h.textContent.replace(/\s+/g, " ").trim());
      var n = 0;
      (function split(el) {
        Array.prototype.slice.call(el.childNodes).forEach(function (node) {
          if (node.nodeType === 3) {
            var frag = document.createDocumentFragment();
            node.textContent.split(/(\s+)/).forEach(function (part) {
              if (!part) return;
              if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(" ")); return; }
              var w = document.createElement("span"), wi = document.createElement("span");
              w.className = "w"; w.setAttribute("aria-hidden", "true"); wi.className = "wi"; wi.style.setProperty("--d", (n++ * 55) + "ms");
              wi.textContent = part; w.appendChild(wi); frag.appendChild(w);
            });
            node.parentNode.replaceChild(frag, node);
          } else if (node.nodeType === 1) split(node);
        });
      })(h);
      io.observe(h);
    });
  }
  if (!fine) return;

  // Hero light follows the pointer
  var hero = document.querySelector(".hero-home");
  if (hero) hero.addEventListener("pointermove", function (ev) {
    var r = hero.getBoundingClientRect();
    hero.style.setProperty("--hx", (ev.clientX - r.left) + "px"); hero.style.setProperty("--hy", (ev.clientY - r.top) + "px");
  });
  // Card spotlights
  document.addEventListener("pointermove", function (ev) {
    var c = ev.target.closest && ev.target.closest(".item, .sit, .index a, .steps li");
    if (!c) return;
    var r = c.getBoundingClientRect();
    c.style.setProperty("--mx", (ev.clientX - r.left) + "px"); c.style.setProperty("--my", (ev.clientY - r.top) + "px");
  }, { passive: true });
  // Magnetic buttons
  document.querySelectorAll(".hero-home .btn, .banner .btn, .finder .btn-primary, .float-cta").forEach(function (b) {
    if (!b.classList.contains("float-cta")) b.classList.add("mag");
    b.addEventListener("pointermove", function (ev) {
      var r = b.getBoundingClientRect();
      b.style.setProperty("--bx", ((ev.clientX - r.left - r.width / 2) * 0.18).toFixed(1) + "px");
      b.style.setProperty("--by", ((ev.clientY - r.top - r.height / 2) * 0.3).toFixed(1) + "px");
    });
    b.addEventListener("pointerleave", function () { b.style.removeProperty("--bx"); b.style.removeProperty("--by"); });
  });
})();
