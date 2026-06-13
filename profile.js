/* ============================================================
   profile.js
   WeatherX — My Profile page logic (SPA-style view switching,
   profile dropdown, username editing, password visibility toggle,
   and save/cancel handling with localStorage persistence)
   ============================================================ */

const PROFILE_STORAGE_KEY = 'weatherx_profile';

/* Tracks which view is currently visible: 'dashboard' | 'profile' */
let currentView = 'dashboard';

document.addEventListener('DOMContentLoaded', () => {
    loadProfileData();
    initProfileNavigation();
    initUsernameEditing();
    initPasswordToggle();
    initProfileSaveCancel();
});

/* ============================================================
   Local Storage Helpers
   ============================================================ */

function getStoredProfile() {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
}

function saveStoredProfile(profile) {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
}

/* Apply any saved profile data (e.g. username) to the UI on load */
function loadProfileData() {
    const profile = getStoredProfile();
    if (!profile || !profile.username) return;

    updateAccountNameDisplays(profile.username);

    const displayUsername = document.getElementById('displayUsername');
    const editUsernameInput = document.getElementById('editUsernameInput');

    if (displayUsername) displayUsername.textContent = profile.username;
    if (editUsernameInput) editUsernameInput.value = profile.username;
}

/* ============================================================
   SPA View Navigation (Dashboard <-> Profile)
   ============================================================ */

function initProfileNavigation() {
    const navMyProfile = document.getElementById('navMyProfile');
    const backToDashboardBtn = document.getElementById('backToDashboardBtn');
    const cancelProfileChanges = document.getElementById('cancelProfileChanges');
    const navHome = document.getElementById('navHome');
    const profileDropdown = document.getElementById('profileDropdown');

    // "My Profile" menu item -> open profile view
    if (navMyProfile) {
        navMyProfile.addEventListener('click', (event) => {
            event.preventDefault();
            switchToView('profile');
            if (profileDropdown) profileDropdown.classList.remove('show');
        });
    }

    // Back arrow inside the profile card -> return to dashboard
    if (backToDashboardBtn) {
        backToDashboardBtn.addEventListener('click', () => {
            switchToView('dashboard');
        });
    }

    // "Cancel" at the bottom of the profile form -> discard edits & go back
    if (cancelProfileChanges) {
        cancelProfileChanges.addEventListener('click', () => {
            discardUnsavedUsernameEdit();
            switchToView('dashboard');
        });
    }

    // Clicking the WeatherX logo while on the profile view returns home
    if (navHome) {
        navHome.addEventListener('click', (event) => {
            if (currentView === 'profile') {
                event.preventDefault();
                switchToView('dashboard');
            }
        });
    }
}

/**
 * Switches between the dashboard view and the profile view,
 * applying the existing .fade-in animation for a smooth transition.
 * @param {'dashboard'|'profile'} viewName
 */
function switchToView(viewName) {
    const dashboardView = document.getElementById('dashboardView');
    const profileView = document.getElementById('profileView');

    if (!dashboardView || !profileView) return;

    const showEl = viewName === 'profile' ? profileView : dashboardView;
    const hideEl = viewName === 'profile' ? dashboardView : profileView;

    hideEl.classList.add('d-none');

    showEl.classList.remove('d-none');
    // Restart the fade-in animation
    showEl.classList.remove('fade-in');
    // eslint-disable-next-line no-unused-expressions
    void showEl.offsetWidth; // force reflow so the animation re-triggers
    showEl.classList.add('fade-in');

    currentView = viewName;
}

/* ============================================================
   Username Editing
   ============================================================ */

function initUsernameEditing() {
    const editUsernameBtn = document.getElementById('editUsernameBtn');
    const cancelUsernameBtn = document.getElementById('cancelUsernameBtn');
    const saveUsernameBtn = document.getElementById('saveUsernameBtn');
    const usernameDisplayWrapper = document.getElementById('usernameDisplayWrapper');
    const usernameEditWrapper = document.getElementById('usernameEditWrapper');
    const editUsernameInput = document.getElementById('editUsernameInput');
    const displayUsername = document.getElementById('displayUsername');

    if (!editUsernameBtn || !usernameDisplayWrapper || !usernameEditWrapper) return;

    // Enter edit mode
    editUsernameBtn.addEventListener('click', () => {
        editUsernameInput.value = displayUsername.textContent.trim();
        toggleUsernameEditMode(true);
        editUsernameInput.focus();
    });

    // Cancel edit -> revert to last saved value, exit edit mode
    cancelUsernameBtn.addEventListener('click', () => {
        editUsernameInput.value = displayUsername.textContent.trim();
        toggleUsernameEditMode(false);
    });

    // Save edit -> update UI + persist to localStorage
    saveUsernameBtn.addEventListener('click', () => {
        const newUsername = editUsernameInput.value.trim();

        if (newUsername === '') {
            editUsernameInput.focus();
            return;
        }

        displayUsername.textContent = newUsername;
        updateAccountNameDisplays(newUsername);
        toggleUsernameEditMode(false);

        const profile = getStoredProfile() || {};
        profile.username = newUsername;
        saveStoredProfile(profile);
    });

    /**
     * Toggles between the read-only username view and the edit form.
     * @param {boolean} isEditing
     */
    function toggleUsernameEditMode(isEditing) {
        if (isEditing) {
            usernameDisplayWrapper.classList.add('d-none');
            usernameEditWrapper.classList.remove('d-none');
            usernameEditWrapper.classList.add('d-flex');
        } else {
            usernameEditWrapper.classList.add('d-none');
            usernameEditWrapper.classList.remove('d-flex');
            usernameDisplayWrapper.classList.remove('d-none');
        }
    }
}

/* If the user is mid-edit and clicks the page-level "Cancel" button,
   close the edit form without saving any unsaved changes. */
function discardUnsavedUsernameEdit() {
    const usernameDisplayWrapper = document.getElementById('usernameDisplayWrapper');
    const usernameEditWrapper = document.getElementById('usernameEditWrapper');
    const editUsernameInput = document.getElementById('editUsernameInput');
    const displayUsername = document.getElementById('displayUsername');

    if (!usernameEditWrapper || usernameEditWrapper.classList.contains('d-none')) return;

    if (editUsernameInput && displayUsername) {
        editUsernameInput.value = displayUsername.textContent.trim();
    }

    usernameEditWrapper.classList.add('d-none');
    usernameEditWrapper.classList.remove('d-flex');
    if (usernameDisplayWrapper) usernameDisplayWrapper.classList.remove('d-none');
}

/* Keeps the avatar dropdown name and the profile header name in sync */
function updateAccountNameDisplays(name) {
    const dropdownAccountName = document.getElementById('dropdownAccountName');
    const displayAccountName = document.getElementById('displayAccountName');

    if (dropdownAccountName) dropdownAccountName.textContent = name;
    if (displayAccountName) displayAccountName.textContent = name;
}

/* ============================================================
   Password Visibility Toggle
   ============================================================ */

function initPasswordToggle() {
    const togglePasswordBtn = document.getElementById('togglePasswordBtn');
    const profilePasswordInput = document.getElementById('profilePasswordInput');
    const passwordEyeIcon = document.getElementById('passwordEyeIcon');

    if (!togglePasswordBtn || !profilePasswordInput) return;

    togglePasswordBtn.addEventListener('click', () => {
        const isCurrentlyHidden = profilePasswordInput.type === 'password';

        profilePasswordInput.type = isCurrentlyHidden ? 'text' : 'password';

        if (passwordEyeIcon) {
            passwordEyeIcon.classList.toggle('bi-eye-fill', !isCurrentlyHidden);
            passwordEyeIcon.classList.toggle('bi-eye-slash-fill', isCurrentlyHidden);
        }

        togglePasswordBtn.setAttribute(
            'title',
            isCurrentlyHidden ? 'Hide Password' : 'Show Password'
        );
    });
}

/* ============================================================
   Profile Save / Cancel (bottom action bar)
   ============================================================ */

function initProfileSaveCancel() {
    const saveProfileChangesBtn = document.getElementById('saveProfileChangesBtn');

    if (!saveProfileChangesBtn) return;

    saveProfileChangesBtn.addEventListener('click', () => {
        const displayUsername = document.getElementById('displayUsername');
        const profile = getStoredProfile() || {};

        if (displayUsername) {
            profile.username = displayUsername.textContent.trim();
        }

        saveStoredProfile(profile);
        showSavedFeedback(saveProfileChangesBtn);
    });
}

/* Briefly shows "Saved!" on the button to confirm persistence */
function showSavedFeedback(button) {
    const originalLabel = button.textContent;

    button.textContent = 'Saved!';
    button.disabled = true;

    setTimeout(() => {
        button.textContent = originalLabel;
        button.disabled = false;
    }, 1200);
}
