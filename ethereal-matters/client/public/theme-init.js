// Applies the saved theme before the page paints, so there's no flash of the wrong colours.
(function () {
  var theme = 'light';
  try {
    // light is the default; a visitor's own choice (saved by the bulb toggle) still wins
    theme = localStorage.getItem('em-theme-v2') || 'light';
  } catch (e) {}
  document.documentElement.dataset.theme = theme === 'dark' ? 'dark' : 'light';
})();
