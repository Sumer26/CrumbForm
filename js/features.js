(() => {
  const flags = Object.freeze({ afterHours: true, cakeBook: true });
  const storageKey = 'crumbform.theme.v1';
  const system = window.matchMedia('(prefers-color-scheme: dark)');
  const chrome = { light: '#fff9f3', dark: '#171219' };

  function readPreference() {
    try {
      const value = localStorage.getItem(storageKey);
      return value === 'light' || value === 'dark' ? value : null;
    } catch {
      return null;
    }
  }

  function apply(theme) {
    const root = document.documentElement;
    const changed = root.dataset.theme !== theme;
    root.dataset.theme = theme;
    root.style.colorScheme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', chrome[theme]);
    if (changed) {
      window.dispatchEvent(new CustomEvent('crumbform:themechange', { detail: { theme } }));
    }
  }

  window.CRUMBFORM_FEATURES = flags;
  window.CrumbformTheme = Object.freeze({ storageKey, system, readPreference, apply });
  apply(flags.afterHours ? readPreference() || (system.matches ? 'dark' : 'light') : 'light');
})();
