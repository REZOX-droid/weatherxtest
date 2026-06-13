/**
 * ui-enhancements.js
 * -----------------------------------------------------------------------
 * Handles UI-level interactions that are independent of weather data:
 * - Theme toggle (light/dark mode) with localStorage persistence
 * - Profile avatar dropdown menu
 *
 * The Settings modal (#settingsModal) is a standard Bootstrap modal
 * triggered via data-bs-toggle/data-bs-target attributes already present
 * in index.html, so Bootstrap's bundled JS handles its open/close,
 * backdrop click, Escape key, and animations natively. This module only
 * ensures the profile dropdown closes cleanly before the modal opens.
 * -----------------------------------------------------------------------
 */

const THEME_STORAGE_KEY = "weatherx-theme";
const DARK_MODE_CLASS = "dark-mode";

/* =========================================================================
 * THEME TOGGLE (Dark Mode / Light Mode)
 * ====================================================================== */

/**
 * Syncs the toggle icon (sun/moon) to match the theme currently applied
 * to <body>. The dark-mode class itself is applied earlier by
 * theme-init.js to avoid a flash of the wrong theme; this function only
 * ensures the icon reflects that state once the DOM is ready.
 */
function syncThemeIcon() {
    const themeIcon = document.getElementById("themeIcon");
    if (!themeIcon) return;

    const isDark = document.body.classList.contains(DARK_MODE_CLASS);

    if (isDark) {
        themeIcon.classList.remove("bi-moon-fill");
        themeIcon.classList.add("bi-sun-fill");
    } else {
        themeIcon.classList.remove("bi-sun-fill");
        themeIcon.classList.add("bi-moon-fill");
    }
}

/**
 * Applies the given theme to the document, updates the toggle icon,
 * and persists the choice to localStorage.
 *
 * @param {"light"|"dark"} theme
 */
function applyTheme(theme) {
    if (theme === "dark") {
        document.body.classList.add(DARK_MODE_CLASS);
    } else {
        document.body.classList.remove(DARK_MODE_CLASS);
    }

    syncThemeIcon();

    try {
        localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch (err) {
        // Persistence failure is non-critical — theme still applies for this session.
    }
}

/**
 * Toggles between light and dark themes and persists the choice.
 */
function toggleTheme() {
    const isDark = document.body.classList.contains(DARK_MODE_CLASS);
    applyTheme(isDark ? "light" : "dark");
}

/**
 * Wires up the theme toggle button's click handler.
 */
function initThemeToggle() {
    const themeToggleBtn = document.getElementById("themeToggleBtn");
    if (!themeToggleBtn) return;

    themeToggleBtn.addEventListener("click", toggleTheme);
}

/* =========================================================================
 * PROFILE DROPDOWN MENU
 * ====================================================================== */

/**
 * Opens the profile dropdown menu.
 *
 * @param {HTMLElement} dropdown
 * @param {HTMLElement} trigger
 */
function openProfileDropdown(dropdown, trigger) {
    dropdown.classList.add("show");
    trigger.setAttribute("aria-expanded", "true");
}

/**
 * Closes the profile dropdown menu.
 *
 * @param {HTMLElement} dropdown
 * @param {HTMLElement} trigger
 */
function closeProfileDropdown(dropdown, trigger) {
    dropdown.classList.remove("show");
    trigger.setAttribute("aria-expanded", "false");
}

/**
 * Toggles the profile dropdown menu open/closed.
 *
 * @param {HTMLElement} dropdown
 * @param {HTMLElement} trigger
 */
function toggleProfileDropdown(dropdown, trigger) {
    if (dropdown.classList.contains("show")) {
        closeProfileDropdown(dropdown, trigger);
    } else {
        openProfileDropdown(dropdown, trigger);
    }
}

/**
 * Wires up all interactions for the profile avatar dropdown:
 * - Click avatar to open/close
 * - Click outside to close
 * - Escape key to close
 * - Clicking "Settings" closes the dropdown before the Bootstrap modal opens
 */
function initProfileDropdown() {
    const profileBtn = document.getElementById("profileBtn");
    const profileDropdown = document.getElementById("profileDropdown");

    if (!profileBtn || !profileDropdown) return;

    // Accessibility attributes for a button acting as a dropdown trigger.
    profileBtn.setAttribute("aria-haspopup", "true");
    profileBtn.setAttribute("aria-expanded", "false");

    // Toggle on avatar click. Stop propagation so the immediate
    // "outside click" listener (attached to document) doesn't fire
    // for this same click and instantly re-close the menu.
    profileBtn.addEventListener("click", (event) => {
        event.stopPropagation();
        toggleProfileDropdown(profileDropdown, profileBtn);
    });

    // Close when clicking anywhere outside the dropdown or its trigger.
    document.addEventListener("click", (event) => {
        const isClickInsideDropdown = profileDropdown.contains(event.target);
        const isClickOnTrigger = profileBtn.contains(event.target);

        if (!isClickInsideDropdown && !isClickOnTrigger && profileDropdown.classList.contains("show")) {
            closeProfileDropdown(profileDropdown, profileBtn);
        }
    });

    // Close on Escape key, regardless of which element has focus.
    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && profileDropdown.classList.contains("show")) {
            closeProfileDropdown(profileDropdown, profileBtn);
            profileBtn.focus();
        }
    });

    // Items that navigate or open a modal should close the dropdown first,
    // so it doesn't remain visibly open behind the modal/backdrop.
    const dropdownItems = profileDropdown.querySelectorAll(".dropdown-item");
    dropdownItems.forEach((item) => {
        item.addEventListener("click", () => {
            closeProfileDropdown(profileDropdown, profileBtn);
        });
    });
}

/* =========================================================================
 * INITIALIZATION
 * ====================================================================== */

document.addEventListener("DOMContentLoaded", () => {
    // Sync the toggle icon with the theme class already applied by
    // theme-init.js (which ran before this script to avoid FOUC).
    syncThemeIcon();

    initThemeToggle();
    initProfileDropdown();
});
