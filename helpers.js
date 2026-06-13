/**
 * helpers.js
 * -----------------------------------------------------------------------
 * Pure utility functions shared across the application:
 * - Input sanitization & validation
 * - Date / time formatting
 * - DOM convenience helpers
 * - Weather data lookups (icons, AQI, UV labels)
 * -----------------------------------------------------------------------
 */

/**
 * Sanitizes raw user input for a city search.
 * - Trims whitespace
 * - Collapses multiple spaces
 * - Strips characters that cannot legitimately appear in a place name
 *   (allows letters, numbers, spaces, hyphens, apostrophes, commas, periods)
 *
 * @param {string} input
 * @returns {string} sanitized city name
 */
function sanitizeCityInput(input) {
    if (typeof input !== "string") return "";

    return input
        .trim()
        .replace(/\s+/g, " ")
        .replace(/[^a-zA-Z0-9\s,.\-']/g, "");
}

/**
 * Validates a sanitized city name.
 *
 * @param {string} city
 * @returns {{ valid: boolean, message?: string }}
 */
function validateCityInput(city) {
    if (!city || city.length === 0) {
        return { valid: false, message: "Please enter a city name." };
    }

    if (city.length < 2) {
        return { valid: false, message: "City name is too short." };
    }

    if (city.length > 85) {
        return { valid: false, message: "City name is too long." };
    }

    if (!/[a-zA-Z]/.test(city)) {
        return { valid: false, message: "Please enter a valid city name." };
    }

    return { valid: true };
}

/**
 * Formats a Date object as "Monday, Oct 24" (matches existing UI copy style).
 *
 * @param {Date} date
 * @returns {string}
 */
function formatLongDate(date) {
    return date.toLocaleDateString("en-US", {
        weekday: "long",
        month: "short",
        day: "numeric"
    });
}

/**
 * Formats a Date (or unix timestamp in seconds) as a 12-hour time string,
 * e.g. "06:24 AM". Optionally applies a timezone offset (seconds) from UTC,
 * as returned by OpenWeather.
 *
 * @param {Date|number} input - Date object or unix timestamp (seconds)
 * @param {number} [timezoneOffsetSeconds] - offset from UTC in seconds
 * @returns {string}
 */
function formatTime(input, timezoneOffsetSeconds) {
    let date;

    if (typeof input === "number") {
        // Unix timestamps from OpenWeather are in UTC seconds.
        const utcMillis = input * 1000;
        const offsetMillis = (timezoneOffsetSeconds || 0) * 1000;
        date = new Date(utcMillis + offsetMillis);

        return date.toLocaleTimeString("en-US", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
            timeZone: "UTC"
        });
    }

    date = input;
    return date.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true
    });
}

/**
 * Formats an hour-of-day for the hourly forecast strip, e.g. "9 AM", "12 PM".
 *
 * @param {number} unixTimestamp - seconds since epoch (UTC)
 * @param {number} [timezoneOffsetSeconds]
 * @returns {string}
 */
function formatHourLabel(unixTimestamp, timezoneOffsetSeconds) {
    const utcMillis = unixTimestamp * 1000;
    const offsetMillis = (timezoneOffsetSeconds || 0) * 1000;
    const date = new Date(utcMillis + offsetMillis);

    return date.toLocaleTimeString("en-US", {
        hour: "numeric",
        hour12: true,
        timeZone: "UTC"
    }).replace(" ", " ");
}

/**
 * Formats a unix timestamp as a short weekday label, e.g. "Today", "Tue".
 * The first entry in a forecast series is always labeled "Today".
 *
 * @param {number} unixTimestamp - seconds since epoch (UTC)
 * @param {number} [timezoneOffsetSeconds]
 * @param {boolean} [isFirst]
 * @returns {string}
 */
function formatDayLabel(unixTimestamp, timezoneOffsetSeconds, isFirst) {
    if (isFirst) return "Today";

    const utcMillis = unixTimestamp * 1000;
    const offsetMillis = (timezoneOffsetSeconds || 0) * 1000;
    const date = new Date(utcMillis + offsetMillis);

    return date.toLocaleDateString("en-US", {
        weekday: "short",
        timeZone: "UTC"
    });
}

/**
 * Rounds a numeric temperature/value for display purposes.
 *
 * @param {number} value
 * @returns {number}
 */
function roundValue(value) {
    return Math.round(Number(value));
}

/**
 * Converts wind speed from OpenWeather units to km/h for display.
 * OpenWeather "metric" units already return m/s, so we convert to km/h.
 *
 * @param {number} metersPerSecond
 * @returns {number}
 */
function metersPerSecondToKmh(metersPerSecond) {
    return roundValue(metersPerSecond * 3.6);
}

/**
 * Returns the icon class + color class for a given OpenWeather icon code.
 *
 * @param {string} iconCode - e.g. "01d"
 * @returns {{ icon: string, color: string }}
 */
function getWeatherIcon(iconCode) {
    return WEATHER_ICON_MAP[iconCode] || DEFAULT_WEATHER_ICON;
}

/**
 * Returns a descriptive label + color class for an OpenWeather AQI value (1-5).
 *
 * @param {number} aqi
 * @returns {{ label: string, color: string }}
 */
function getAqiLabel(aqi) {
    return AQI_LABELS[aqi] || { label: "Unknown", color: "text-muted" };
}

/**
 * Returns a descriptive label for a UV index value.
 *
 * @param {number} uvIndex
 * @returns {string}
 */
function getUvLabel(uvIndex) {
    const band = UV_LABELS.find((b) => uvIndex <= b.max);
    return band ? band.label : "Unknown";
}

/**
 * Shorthand for document.getElementById with a descriptive error if missing.
 *
 * @param {string} id
 * @returns {HTMLElement|null}
 */
function $(id) {
    return document.getElementById(id);
}

/**
 * Sets the text content of an element by id, if it exists.
 *
 * @param {string} id
 * @param {string|number} value
 */
function setText(id, value) {
    const el = $(id);
    if (el) el.textContent = value;
}

/**
 * Replaces the class list of an <i> icon element while preserving
 * any size utility classes (fs-*, display-*) already present.
 *
 * @param {HTMLElement} iconEl
 * @param {string} newIconClass - e.g. "bi-sun-fill"
 * @param {string} newColorClass - e.g. "text-warning"
 */
function updateIconElement(iconEl, newIconClass, newColorClass) {
    if (!iconEl) return;

    // Preserve classes that aren't the icon glyph (bi-*) or color (text-*)
    const preserved = Array.from(iconEl.classList).filter((cls) => {
        return !cls.startsWith("bi-") && !cls.startsWith("text-");
    });

    // Always keep the base "bi" class for Bootstrap Icons.
    if (!preserved.includes("bi")) {
        preserved.unshift("bi");
    }

    iconEl.className = [...preserved, newIconClass, newColorClass].join(" ");
}

/**
 * Simple debounce utility - delays invoking fn until after `delay` ms
 * have elapsed since the last call.
 *
 * @param {Function} fn
 * @param {number} delay
 * @returns {Function}
 */
function debounce(fn, delay) {
    let timeoutId;
    return function debounced(...args) {
        clearTimeout(timeoutId);
        timeoutId = setTimeout(() => fn.apply(this, args), delay);
    };
}
