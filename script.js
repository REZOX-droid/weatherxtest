/**
 * script.js
 * -----------------------------------------------------------------------
 * Application entry point. Wires up event listeners, orchestrates the
 * fetch -> transform -> render pipeline, and handles top-level error
 * routing. No DOM-writing logic lives here directly — that belongs to
 * uiController.js.
 * -----------------------------------------------------------------------
 */

document.addEventListener("DOMContentLoaded", () => {
    initSearchHandlers();
    initMobileSearchToggle();

    // Load the default city on first paint.
    loadWeatherForCity(CONFIG.DEFAULT_CITY);
});

/**
 * Wires up the desktop and mobile search inputs/buttons:
 * - Click on the search button triggers a search.
 * - Enter key in either input triggers a search.
 * - Empty/invalid input is rejected before any network call.
 */
function initSearchHandlers() {
    const desktopInput = $("cityInput");
    const mobileInput = $("cityInputMobile");
    const searchBtn = $("searchBtn");

    const triggerSearch = (sourceInput) => {
        const rawValue = sourceInput ? sourceInput.value : "";
        const sanitized = sanitizeCityInput(rawValue);
        const validation = validateCityInput(sanitized);

        if (!validation.valid) {
            showError(validation.message);
            return;
        }

        hideError();
        loadWeatherForCity(sanitized);

        // Reflect the sanitized value back into the input for clarity.
        if (sourceInput) sourceInput.value = sanitized;
    };

    if (searchBtn) {
        searchBtn.addEventListener("click", () => triggerSearch(desktopInput));
    }

    if (desktopInput) {
        desktopInput.addEventListener("keydown", (event) => {
            if (event.key === "Enter") {
                event.preventDefault();
                triggerSearch(desktopInput);
            }
        });
    }

    if (mobileInput) {
        mobileInput.addEventListener("keydown", (event) => {
            if (event.key === "Enter") {
                event.preventDefault();
                triggerSearch(mobileInput);
            }
        });
    }
}

/**
 * Wires up the mobile search icon button to reveal/hide the mobile
 * search input bar.
 */
function initMobileSearchToggle() {
    const toggleBtn = $("mobileSearchToggle");
    const wrapper = $("mobileSearchWrapper");

    if (!toggleBtn || !wrapper) return;

    toggleBtn.addEventListener("click", () => {
        const isHidden = wrapper.classList.contains("d-none");

        if (isHidden) {
            wrapper.classList.remove("d-none");
            wrapper.classList.add("d-flex");
            const input = $("cityInputMobile");
            if (input) input.focus();
        } else {
            wrapper.classList.add("d-none");
            wrapper.classList.remove("d-flex");
        }
    });
}

/**
 * Full orchestration pipeline for loading weather data for a given city:
 * 1. Show loading state.
 * 2. Fetch current weather.
 * 3. Fetch forecast (hourly + daily + AQI/UV) using resolved coordinates.
 * 4. Render everything via uiController.
 * 5. Handle and surface any errors.
 * 6. Hide loading state.
 *
 * @param {string} city - sanitized city name
 */
async function loadWeatherForCity(city) {
    showLoading();
    hideError();

    try {
        const currentData = await fetchCurrentWeather(city);
        updateCurrentWeather(currentData);

        const forecastData = await fetchForecast(city, currentData.coords);

        if (hasApiKey()) {
            renderLiveForecast(forecastData, currentData);
        } else {
            renderMockForecast(forecastData);
        }
    } catch (error) {
        handleWeatherError(error);
    } finally {
        hideLoading();
    }
}

/**
 * Transforms and renders live OpenWeather forecast data (5-day/3-hour
 * forecast + air pollution) into the hourly strip, weekly forecast, and
 * highlights panel.
 *
 * @param {Object} forecastData - { forecastList, city, airQuality }
 * @param {Object} currentData - current weather payload (for timezone/UV fallback)
 */
function renderLiveForecast(forecastData, currentData) {
    const timezoneOffset = (forecastData.city && forecastData.city.timezone) || currentData.timezone || 0;

    // Hourly: take the next N entries directly from the 3-hour forecast list.
    const hourlyItems = forecastData.forecastList.slice(0, CONFIG.HOURLY_ITEMS).map((entry) => ({
        dt: entry.dt,
        temp: entry.main.temp,
        weather: entry.weather
    }));
    updateHourlyForecast(hourlyItems, timezoneOffset);

    // Daily: aggregate the 3-hour entries into per-day min/max + a representative icon.
    const dailyItems = aggregateDailyForecast(forecastData.forecastList, timezoneOffset);
    updateWeeklyForecast(dailyItems, timezoneOffset);

    // Highlights
    const airQuality = forecastData.airQuality && forecastData.airQuality.list && forecastData.airQuality.list[0]
        ? { aqi: forecastData.airQuality.list[0].main.aqi }
        : null;

    updateWeatherHighlights({
        windSpeedKmh: currentData.wind ? metersPerSecondToKmh(currentData.wind.speed) : undefined,
        sunrise: currentData.sys && currentData.sys.sunrise ? formatTime(currentData.sys.sunrise, timezoneOffset) : undefined,
        sunset: currentData.sys && currentData.sys.sunset ? formatTime(currentData.sys.sunset, timezoneOffset) : undefined,
        humidity: currentData.main ? currentData.main.humidity : undefined,
        pressure: currentData.main ? currentData.main.pressure : undefined,
        airQuality: airQuality,
        // OpenWeather's free 5-day forecast endpoint does not include UV index;
        // the One Call API (uvi field) can be wired in here once available.
        uvIndex: undefined
    });
}

/**
 * Renders mock forecast data (demo mode) into the hourly strip, weekly
 * forecast, and highlights panel.
 *
 * @param {Object} forecastData - { hourly, daily, airQuality, uvIndex }
 */
function renderMockForecast(forecastData) {
    updateHourlyForecast(forecastData.hourly, 0);
    updateWeeklyForecast(forecastData.daily, 0);

    updateWeatherHighlights({
        uvIndex: forecastData.uvIndex,
        airQuality: forecastData.airQuality
    });
}

/**
 * Groups a 5-day/3-hour OpenWeather forecast list into one entry per day,
 * computing min/max temperatures and choosing a representative icon
 * (the entry closest to midday).
 *
 * @param {Array<Object>} forecastList
 * @param {number} timezoneOffsetSeconds
 * @returns {Array<{ dt: number, temp: { min: number, max: number }, weather: Array }>}
 */
function aggregateDailyForecast(forecastList, timezoneOffsetSeconds) {
    const dayMap = new Map();

    forecastList.forEach((entry) => {
        const localDate = new Date((entry.dt + timezoneOffsetSeconds) * 1000);
        const dayKey = localDate.toISOString().slice(0, 10); // YYYY-MM-DD
        const hour = localDate.getUTCHours();

        if (!dayMap.has(dayKey)) {
            dayMap.set(dayKey, {
                dt: entry.dt,
                min: entry.main.temp_min,
                max: entry.main.temp_max,
                middayEntry: entry,
                middayDistance: Math.abs(hour - 12)
            });
        } else {
            const existing = dayMap.get(dayKey);
            existing.min = Math.min(existing.min, entry.main.temp_min);
            existing.max = Math.max(existing.max, entry.main.temp_max);

            const distance = Math.abs(hour - 12);
            if (distance < existing.middayDistance) {
                existing.middayEntry = entry;
                existing.middayDistance = distance;
            }
        }
    });

    return Array.from(dayMap.values())
        .slice(0, CONFIG.WEEKLY_DAYS)
        .map((day) => ({
            dt: day.dt,
            temp: { min: day.min, max: day.max },
            weather: day.middayEntry.weather
        }));
}

/**
 * Maps thrown errors to user-facing messages and displays them via the
 * UI controller's error toast.
 *
 * @param {Error} error
 */
function handleWeatherError(error) {
    if (error instanceof CityNotFoundError) {
        showError(error.message);
    } else if (error instanceof NetworkError) {
        showError(error.message);
    } else if (error instanceof InvalidDataError) {
        showError(error.message);
    } else {
        showError("Something went wrong while fetching weather data. Please try again.");
    }

    // Surface details in the console for developers without exposing
    // technical internals to end users.
    console.error("WeatherX error:", error);
}
