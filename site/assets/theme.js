// Light / dark theme, shared by every page. Loaded in <head> (not deferred) so the
// right theme is set before the page paints — no white flash in dark mode.
// Order: the visitor's own choice (saved) → their device setting → light.
(function () {
  var KEY = "picons-theme";
  var root = document.documentElement;
  var mq = window.matchMedia("(prefers-color-scheme: dark)");

  function saved() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }

  function label() {
    var next = root.dataset.theme === "dark" ? "light" : "dark";
    var buttons = document.querySelectorAll("[data-theme-toggle]");
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].setAttribute("aria-label", "Switch to " + next + " theme");
      buttons[i].title = "Switch to " + next + " theme";
    }
  }

  function apply(theme) {
    root.dataset.theme = theme;
    label();
  }

  apply(saved() || (mq.matches ? "dark" : "light"));

  // Follow the device setting while the visitor hasn't picked a theme themselves.
  mq.addEventListener("change", function (e) {
    if (!saved()) apply(e.matches ? "dark" : "light");
  });

  // Keep other open tabs of the site in step.
  window.addEventListener("storage", function (e) {
    if (e.key === KEY && e.newValue) apply(e.newValue);
  });

  document.addEventListener("DOMContentLoaded", label);

  document.addEventListener("click", function (e) {
    if (!e.target.closest("[data-theme-toggle]")) return;
    var next = root.dataset.theme === "dark" ? "light" : "dark";
    apply(next);
    try { localStorage.setItem(KEY, next); } catch (err) { /* private mode: still switches */ }
  });
})();
