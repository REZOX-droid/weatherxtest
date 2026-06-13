/**
 * config.js
 * -----------------------------------------------------------------------
 * Central configuration for the WeatherX dashboard.
 *
 * Paste your OpenWeather API key into CONFIG.API_KEY when you have one.
 * Until a key is provided, the app automatically falls back to realistic
 * mock data so the UI remains fully interactive and demonstrable.
 * -----------------------------------------------------------------------
 */

const CONFIG = {
    // OpenWeather API key. Leave empty to run in mock/demo mode.
    API_KEY: "d89b4fc70755fd40267ac54b1f61bc95",

    // OpenWeather API base URL (no trailing slash).
    BASE_URL: "https://api.openweathermap.org/data/2.5",

    // OpenWeather Geocoding API (used to resolve city names to coordinates).
    GEO_URL: "https://api.openweathermap.org/geo/1.0",

    // Units: "metric" => Celsius, km/h | "imperial" => Fahrenheit, mph
    UNITS: "metric",

    // Default city shown on first load.
    DEFAULT_CITY: "San Francisco",

    // Number of hourly forecast entries to render in "Today at a Glance".
    HOURLY_ITEMS: 6,

    // Number of days to render in the "7-Day Forecast" panel.
    WEEKLY_DAYS: 7
};

/**
 * Returns true when a real OpenWeather API key has been configured.
 * @returns {boolean}
 */
function hasApiKey() {
    return typeof CONFIG.API_KEY === "string" && CONFIG.API_KEY.trim().length > 0;
}

/**
 * Maps OpenWeather condition codes / icon codes to Bootstrap Icon classes
 * and a contextual color utility class, so the existing glassmorphic
 * design language is preserved for any city / condition combination.
 *
 * OpenWeather icon codes follow the pattern "<id><d|n>" where the suffix
 * indicates day (d) or night (n). See:
 * https://openweathermap.org/weather-conditions
 */
const WEATHER_ICON_MAP = {
    // Clear
    "01d": { icon: "bi-sun-fill", color: "text-warning" },
    "01n": { icon: "bi-moon-stars-fill", color: "text-secondary" },

    // Few clouds
    "02d": { icon: "bi-cloud-sun-fill", color: "text-accent" },
    "02n": { icon: "bi-cloud-moon-fill", color: "text-secondary" },

    // Scattered / broken clouds
    "03d": { icon: "bi-cloud-fill", color: "text-muted" },
    "03n": { icon: "bi-cloud-fill", color: "text-muted" },
    "04d": { icon: "bi-clouds-fill", color: "text-muted" },
    "04n": { icon: "bi-clouds-fill", color: "text-muted" },

    // Rain showers
    "09d": { icon: "bi-cloud-drizzle-fill", color: "text-primary" },
    "09n": { icon: "bi-cloud-drizzle-fill", color: "text-primary" },

    // Rain
    "10d": { icon: "bi-cloud-rain-fill", color: "text-primary" },
    "10n": { icon: "bi-cloud-rain-fill", color: "text-primary" },

    // Thunderstorm
    "11d": { icon: "bi-cloud-lightning-rain-fill", color: "text-secondary" },
    "11n": { icon: "bi-cloud-lightning-rain-fill", color: "text-secondary" },

    // Snow
    "13d": { icon: "bi-snow", color: "text-info" },
    "13n": { icon: "bi-snow", color: "text-info" },

    // Mist / fog / haze
    "50d": { icon: "bi-cloud-haze-fill", color: "text-muted" },
    "50n": { icon: "bi-cloud-haze-fill", color: "text-muted" }
};

/**
 * Fallback icon used when an OpenWeather icon code is missing or unrecognized.
 */
const DEFAULT_WEATHER_ICON = { icon: "bi-cloud-sun", color: "text-primary" };

/**
 * Air Quality Index (AQI) descriptive bands, matching OpenWeather's
 * Air Pollution API "aqi" field (1-5 scale).
 */
const AQI_LABELS = {
    1: { label: "Good", color: "text-success" },
    2: { label: "Fair", color: "text-success" },
    3: { label: "Moderate", color: "text-warning" },
    4: { label: "Poor", color: "text-danger" },
    5: { label: "Very Poor", color: "text-danger" }
};

/**
 * UV Index descriptive bands (standard EPA scale).
 */
const UV_LABELS = [
    { max: 2, label: "Low" },
    { max: 5, label: "Moderate" },
    { max: 7, label: "High" },
    { max: 10, label: "Very High" },
    { max: Infinity, label: "Extreme" }
];
