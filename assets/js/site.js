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
