/* ============================================================
   about.js
   WeatherX — About Us page module (fully isolated)
   -----------------------------------------------------------------------
   This file ONLY handles opening/closing the About Us view.
   It does NOT touch, call, or depend on anything from profile.js,
   help.js, script.js, ui-enhancements.js, or any other existing file.

   Everything below is wrapped in a single IIFE (Immediately Invoked
   Function Expression) so that:
     - No new global variables or functions are created.
     - There is zero risk of name collisions with existing scripts.
     - This module can be safely added or removed without affecting
       any other part of the app.

   Implementation mirrors help.js exactly — same architecture,
   same patterns, same variable names (scoped locally).
   ============================================================ */

(function () {
    'use strict';

    /* Remembers which view was on screen before About Us was
       opened, so the "Back" button can restore it correctly. This
       variable is local to this IIFE only — it is NOT global. */
    var previousViewId = 'dashboardView';

    /**
     * Returns the ID of whichever top-level view is currently visible
     * (dashboard, profile, or help), so we know what to restore later.
     * Uses simple, scoped getElementById lookups only.
     */
    function getCurrentlyVisibleViewId() {
        var profileView = document.getElementById('profileView');
        var helpView    = document.getElementById('helpView');

        if (profileView && !profileView.classList.contains('d-none')) {
            return 'profileView';
        }

        if (helpView && !helpView.classList.contains('d-none')) {
            return 'helpView';
        }

        // Default / fallback: dashboard.
        return 'dashboardView';
    }

    /**
     * Re-triggers the existing .fade-in animation on an element by
     * removing and re-adding the class. Does not add any new CSS.
     */
    function replayFadeIn(element) {
        if (!element) return;
        element.classList.remove('fade-in');
        // Force a reflow so the browser registers the class removal
        // before it is added back, restarting the CSS animation.
        void element.offsetWidth;
        element.classList.add('fade-in');
    }

    /**
     * Opens the About Us view:
     * - Hides whichever view (dashboard, profile, or help) is currently shown.
     * - Shows #aboutView.
     */
    function openAboutView() {
        var aboutView = document.getElementById('aboutView');
        if (!aboutView) return;

        previousViewId = getCurrentlyVisibleViewId();

        var activeView = document.getElementById(previousViewId);
        if (activeView) {
            activeView.classList.add('d-none');
        }

        aboutView.classList.remove('d-none');
        replayFadeIn(aboutView);
    }

    /**
     * Closes the About Us view and restores whichever view
     * (dashboard, profile, or help) was visible before it was opened.
     */
    function closeAboutView() {
        var aboutView = document.getElementById('aboutView');
        if (!aboutView) return;

        aboutView.classList.add('d-none');

        var restoreView = document.getElementById(previousViewId);
        if (restoreView) {
            restoreView.classList.remove('d-none');
            replayFadeIn(restoreView);
        }
    }

    /**
     * Wires up every interaction needed for the About Us view.
     * Called once, after the DOM is ready.
     */
    function initAboutModule() {
        var navAboutApp              = document.getElementById('navAboutApp');
        var backToDashboardFromAbout = document.getElementById('backToDashboardFromAbout');
        var profileDropdown          = document.getElementById('profileDropdown');
        var aboutView                = document.getElementById('aboutView');

        // "About App" dropdown item -> open the About Us view.
        if (navAboutApp) {
            navAboutApp.addEventListener('click', function (event) {
                event.preventDefault();
                openAboutView();

                // Close the account dropdown menu, same as other menu items.
                if (profileDropdown) {
                    profileDropdown.classList.remove('show');
                }
            });
        }

        // Back button inside the About Us card -> return to
        // whichever view was active before (dashboard, profile, or help).
        if (backToDashboardFromAbout) {
            backToDashboardFromAbout.addEventListener('click', function () {
                closeAboutView();
            });
        }

        // Optional: Escape key closes the About Us view, only
        // while it is actually open.
        document.addEventListener('keydown', function (event) {
            if (
                event.key === 'Escape' &&
                aboutView &&
                !aboutView.classList.contains('d-none')
            ) {
                closeAboutView();
            }
        });
    }

    document.addEventListener('DOMContentLoaded', initAboutModule);
})();
