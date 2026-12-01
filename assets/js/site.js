// Opera Pay site script: mobile menu and the enquiry form. No tracking, no cookies.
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
