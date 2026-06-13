/* ============================================================
   help.js
   WeatherX — Help & Support page module (fully isolated)
   -----------------------------------------------------------------------
   This file ONLY handles opening/closing the Help & Support view.
   It does NOT touch, call, or depend on anything from profile.js,
   script.js, ui-enhancements.js, or any other existing file.

   Everything below is wrapped in a single IIFE (Immediately Invoked
   Function Expression) so that:
     - No new global variables or functions are created.
     - There is zero risk of name collisions with existing scripts.
     - This module can be safely added or removed without affecting
       any other part of the app.
   ============================================================ */

(function () {
    'use strict';

    /* Remembers which view was on screen before Help & Support was
       opened, so the "Back" button can restore it correctly. This
       variable is local to this IIFE only — it is NOT global. */
    var previousViewId = 'dashboardView';

    /**
     * Returns the ID of whichever top-level view is currently visible
     * (dashboard or profile), so we know what to restore later.
     * Uses simple, scoped getElementById lookups only.
     */
    function getCurrentlyVisibleViewId() {
        var profileView = document.getElementById('profileView');

        if (profileView && !profileView.classList.contains('d-none')) {
            return 'profileView';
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
     * Opens the Help & Support view:
     * - Hides whichever view (dashboard or profile) is currently shown.
     * - Shows #helpView.
     */
    function openHelpView() {
        var helpView = document.getElementById('helpView');
        if (!helpView) return;

        previousViewId = getCurrentlyVisibleViewId();

        var activeView = document.getElementById(previousViewId);
        if (activeView) {
            activeView.classList.add('d-none');
        }

        helpView.classList.remove('d-none');
        replayFadeIn(helpView);
    }

    /**
     * Closes the Help & Support view and restores whichever view
     * (dashboard or profile) was visible before it was opened.
     */
    function closeHelpView() {
        var helpView = document.getElementById('helpView');
        if (!helpView) return;

        helpView.classList.add('d-none');

        var restoreView = document.getElementById(previousViewId);
        if (restoreView) {
            restoreView.classList.remove('d-none');
            replayFadeIn(restoreView);
        }
    }

    /**
     * Wires up every interaction needed for the Help & Support view.
     * Called once, after the DOM is ready.
     */
    function initHelpSupportModule() {
        var navHelpSupport = document.getElementById('navHelpSupport');
        var backToDashboardFromHelp = document.getElementById('backToDashboardFromHelp');
        var profileDropdown = document.getElementById('profileDropdown');
        var helpView = document.getElementById('helpView');

        // "Help & Support" dropdown item -> open the Help & Support view.
        if (navHelpSupport) {
            navHelpSupport.addEventListener('click', function (event) {
                event.preventDefault();
                openHelpView();

                // Close the account dropdown menu, same as other menu items.
                if (profileDropdown) {
                    profileDropdown.classList.remove('show');
                }
            });
        }

        // Back button inside the Help & Support card -> return to
        // whichever view was active before (dashboard or profile).
        if (backToDashboardFromHelp) {
            backToDashboardFromHelp.addEventListener('click', function () {
                closeHelpView();
            });
        }

        // Optional: Escape key closes the Help & Support view, only
        // while it is actually open.
        document.addEventListener('keydown', function (event) {
            if (
                event.key === 'Escape' &&
                helpView &&
                !helpView.classList.contains('d-none')
            ) {
                closeHelpView();
            }
        });
    }

    document.addEventListener('DOMContentLoaded', initHelpSupportModule);
})();
