/**
 * uiController.js
 * -----------------------------------------------------------------------
 * Owns all DOM rendering and UI state. No fetch calls live here — this
 * module only ever receives already-fetched data and writes it to the DOM,
 * or manages loading/error UI state.
 * -----------------------------------------------------------------------
 */

/**
 * Shows the full-screen loading overlay and disables search controls.
 */
function showLoading() {
    const overlay = $("loadingOverlay");
    if (overlay) {
        overlay.classList.remove("d-none");
        overlay.classList.add("d-flex");
    }
    setSearchDisabled(true);
}

/**
 * Hides the full-screen loading overlay and re-enables search controls.
 */
function hideLoading() {
    const overlay = $("loadingOverlay");
    if (overlay) {
        overlay.classList.add("d-none");
        overlay.classList.remove("d-flex");
    }
    setSearchDisabled(false);
}

/**
 * Enables or disables the search input(s) and button during a request.
 *
 * @param {boolean} disabled
 */
function setSearchDisabled(disabled) {
    [$("cityInput"), $("cityInputMobile"), $("searchBtn")].forEach((el) => {
        if (el) el.disabled = disabled;
    });
}

/**
 * Displays an error toast with the given message for a few seconds.
 *
 * @param {string} message
 */
function showError(message) {
    const toast = $("errorToast");
    const text = $("errorToastMessage");

    if (!toast || !text) return;

    text.textContent = message;
    toast.classList.remove("d-none");
    toast.classList.add("d-flex");

    // Auto-dismiss after 5 seconds.
    clearTimeout(showError._timeoutId);
    showError._timeoutId = setTimeout(() => {
        toast.classList.add("d-none");
        toast.classList.remove("d-flex");
    }, 5000);
}

/**
 * Immediately hides the error toast, if visible.
 */
function hideError() {
    const toast = $("errorToast");
    if (!toast) return;
    toast.classList.add("d-none");
    toast.classList.remove("d-flex");
    clearTimeout(showError._timeoutId);
}

/**
 * Updates the main "current weather" card with fresh data.
 *
 * @param {Object} data - shape returned by fetchCurrentWeather()
 */
function updateCurrentWeather(data) {
    if (!data || !data.main || !data.weather || !data.weather[0]) {
        showError("Current weather data is incomplete.");
        return;
    }

    const cityLabel = data.resolvedCountry
        ? `${data.resolvedName}, ${data.resolvedCountry}`
        : data.resolvedName || data.name || "Unknown Location";

    setText("cityName", cityLabel);
    setText("currentDate", formatLongDate(new Date()));

    setText("currentTemp", roundValue(data.main.temp));
    setText("currentCondition", data.weather[0].description.replace(
        /\w\S*/g,
        (txt) => txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase()
    ));

    setText("tempHigh", roundValue(data.main.temp_max));
    setText("tempLow", roundValue(data.main.temp_min));
    setText("feelsLike", roundValue(data.main.feels_like));

    const visibilityKm = data.visibility ? (data.visibility / 1000).toFixed(1) : "--";
    setText("visibility", visibilityKm);

    const iconInfo = getWeatherIcon(data.weather[0].icon);
    updateIconElement($("currentWeatherIcon"), iconInfo.icon, iconInfo.color);

    // Wind speed + pressure + humidity also feed the highlights panel,
    // but are kept in sync here in case current weather updates independently.
    setText("humidity", data.main.humidity);
    setText("pressure", data.main.pressure);

    if (data.wind && typeof data.wind.speed === "number") {
        setText("windSpeed", metersPerSecondToKmh(data.wind.speed));
    }

    if (data.sys) {
        const tz = data.timezone || 0;
        if (data.sys.sunrise) setText("sunriseTime", formatTime(data.sys.sunrise, tz));
        if (data.sys.sunset) setText("sunsetTime", formatTime(data.sys.sunset, tz));
    }
}

/**
 * Renders the "Today at a Glance" hourly forecast strip.
 *
 * @param {Array<Object>} hourlyItems - array of { dt, temp, weather: [{icon}] }
 * @param {number} [timezoneOffsetSeconds]
 */
function updateHourlyForecast(hourlyItems, timezoneOffsetSeconds) {
    const container = $("hourlyForecastContainer");
    if (!container) return;

    if (!Array.isArray(hourlyItems) || hourlyItems.length === 0) {
        showError("Hourly forecast data is unavailable.");
        return;
    }

    container.innerHTML = "";

    hourlyItems.slice(0, CONFIG.HOURLY_ITEMS).forEach((item, index) => {
        if (!item.weather || !item.weather[0]) return;

        const iconInfo = getWeatherIcon(item.weather[0].icon);
        const timeLabel = formatHourLabel(item.dt, timezoneOffsetSeconds);
        const highlightClass = index === 0 ? " bg-primary-soft" : "";

        const wrapper = document.createElement("div");
        wrapper.className = `hourly-item text-center glass-card-inner p-3 rounded-4 min-w-100${highlightClass}`;
        wrapper.innerHTML = `
            <p class="text-muted mb-2">${timeLabel}</p>
            <i class="bi ${iconInfo.icon} ${iconInfo.color} fs-3 mb-2 d-block"></i>
            <p class="fw-bold mb-0">${roundValue(item.temp)}°</p>
        `;

        container.appendChild(wrapper);
    });
}

/**
 * Renders the "7-Day Forecast" panel.
 *
 * @param {Array<Object>} dailyItems - array of { dt, temp: {min, max}, weather: [{icon}] }
 * @param {number} [timezoneOffsetSeconds]
 */
function updateWeeklyForecast(dailyItems, timezoneOffsetSeconds) {
    const container = $("weeklyForecastContainer");
    if (!container) return;

    if (!Array.isArray(dailyItems) || dailyItems.length === 0) {
        showError("Weekly forecast data is unavailable.");
        return;
    }

    container.innerHTML = "";

    dailyItems.slice(0, CONFIG.WEEKLY_DAYS).forEach((item, index) => {
        if (!item.weather || !item.weather[0] || !item.temp) return;

        const iconInfo = getWeatherIcon(item.weather[0].icon);
        const dayLabel = formatDayLabel(item.dt, timezoneOffsetSeconds, index === 0);

        const row = document.createElement("div");
        row.className = "d-flex align-items-center justify-content-between";
        row.innerHTML = `
            <span class="text-muted forecast-day">${dayLabel}</span>
            <i class="bi ${iconInfo.icon} ${iconInfo.color} fs-5"></i>
            <span class="fw-semibold">${roundValue(item.temp.min)}° <span class="text-muted ms-2">${roundValue(item.temp.max)}°</span></span>
        `;

        container.appendChild(row);
    });
}

/**
 * Updates the "Weather Highlights" grid (UV, wind, sunrise/sunset, humidity,
 * AQI, pressure).
 *
 * @param {Object} highlights
 * @param {number} [highlights.uvIndex]
 * @param {number} [highlights.windSpeedKmh]
 * @param {string} [highlights.sunrise] - pre-formatted time string
 * @param {string} [highlights.sunset] - pre-formatted time string
 * @param {number} [highlights.humidity]
 * @param {number} [highlights.pressure]
 * @param {{ aqi: number, value?: number }} [highlights.airQuality]
 */
function updateWeatherHighlights(highlights) {
    if (!highlights) return;

    if (typeof highlights.uvIndex === "number") {
        setText("uvIndex", highlights.uvIndex);
        setText("uvLabel", getUvLabel(highlights.uvIndex));
    }

    if (typeof highlights.windSpeedKmh === "number") {
        setText("windSpeed", highlights.windSpeedKmh);
    }

    if (highlights.sunrise) setText("sunriseTime", highlights.sunrise);
    if (highlights.sunset) setText("sunsetTime", highlights.sunset);

    if (typeof highlights.humidity === "number") {
        setText("humidity", highlights.humidity);
    }

    if (typeof highlights.pressure === "number") {
        setText("pressure", highlights.pressure);
    }

    if (highlights.airQuality && typeof highlights.airQuality.aqi === "number") {
        const { label, color } = getAqiLabel(highlights.airQuality.aqi);
        const displayValue = typeof highlights.airQuality.value === "number"
            ? highlights.airQuality.value
            : highlights.airQuality.aqi;

        setText("aqiValue", displayValue);

        const aqiLabelEl = $("aqiLabel");
        const aqiIconEl = $("aqiIcon");

        if (aqiLabelEl) {
            aqiLabelEl.textContent = label;
            aqiLabelEl.className = `fs-6 fw-normal ${color}`;
        }

        if (aqiIconEl) {
            updateIconElement(aqiIconEl, "bi-lungs", color);
        }
    }
}
