/**
 * theme-init.js
 * -----------------------------------------------------------------------
 * Applies the saved (or OS-preferred) theme to <body> as early as possible
 * — before the rest of the page renders — to prevent a flash of the wrong
 * theme (FOUC) on page load. The full theme toggle logic, including the
 * icon swap and click handler, lives in ui-enhancements.js.
 * -----------------------------------------------------------------------
 */
(function () {
    const THEME_STORAGE_KEY = "weatherx-theme";
    const DARK_MODE_CLASS = "dark-mode";

    let savedTheme = null;
    try {
        savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
    } catch (err) {
        savedTheme = null;
    }

    let useDark;
    if (savedTheme === "dark" || savedTheme === "light") {
        useDark = savedTheme === "dark";
    } else {
        useDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    }

    if (useDark) {
        document.body.classList.add(DARK_MODE_CLASS);
    }
})();
