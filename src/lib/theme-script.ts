// inline script that runs before paint so we never flash the wrong theme
export const themeScript = `
(function() {
  try {
    var stored = localStorage.getItem('suiviz-theme');
    var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    var dark = stored ? stored === 'dark' : false; // default: light
    if (stored == null && prefersDark) { dark = false; } // still default light unless user toggles
    if (dark) document.documentElement.classList.add('dark');
  } catch (e) {}
})();
`;
