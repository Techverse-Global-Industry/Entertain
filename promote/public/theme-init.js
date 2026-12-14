// Runs before the app paints: applies the saved appearance, and turns on a
// lighter mode for phones that ask to save data or are on a slow connection.
(function () {
  var root = document.documentElement;
  try {
    var saved = localStorage.getItem("promote-theme");
    var dark = saved ? saved === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
    root.dataset.theme = dark ? "dark" : "light";
  } catch (e) {
    root.dataset.theme = "light";
  }
  function lite() {
    try {
      var c = navigator.connection;
      return Boolean(
        (c && (c.saveData || /(^|-)(2g|3g)$/.test(c.effectiveType || ""))) ||
          window.matchMedia("(prefers-reduced-data: reduce)").matches,
      );
    } catch (e) {
      return false;
    }
  }
  function apply() {
    if (lite()) root.dataset.lite = "true";
    else delete root.dataset.lite;
  }
  apply();
  try {
    navigator.connection && navigator.connection.addEventListener("change", apply);
  } catch (e) {}
})();
