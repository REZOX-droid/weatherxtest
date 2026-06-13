/**
 * weatherService.js
 * -----------------------------------------------------------------------
 * Handles all data acquisition for the dashboard.
 *
 * When CONFIG.API_KEY is empty, every fetch function transparently returns
 * realistic mock data (via generateMockWeatherData / generateMockForecast)
 * so the UI remains fully functional in demo mode. Once a valid OpenWeather
 * API key is supplied, the same functions automatically switch to live data
 * with no further code changes required.
 *
 * Custom error types are used so the UI layer can distinguish between
 * network failures, invalid city names, and malformed API responses.
 * -----------------------------------------------------------------------
 */

/** Thrown when a requested city cannot be found / geocoded. */
class CityNotFoundError extends Error {
    constructor(city) {
        super(`We couldn't find "${city}". Please check the spelling and try again.`);
        this.name = "CityNotFoundError";
    }
}

/** Thrown when a network request fails outright (offline, DNS, CORS, etc.). */
class NetworkError extends Error {
    constructor(originalError) {
        super("Network error: unable to reach the weather service. Please check your connection.");
        this.name = "NetworkError";
        this.originalError = originalError;
    }
}

/** Thrown when the API responds successfully but the payload is malformed. */
class InvalidDataError extends Error {
    constructor(detail) {
        super(`Received unexpected data from the weather service${detail ? `: ${detail}` : "."}`);
        this.name = "InvalidDataError";
    }
}

/**
 * Resolves a city name to geographic coordinates using the OpenWeather
 * Geocoding API.
 *
 * @param {string} city - sanitized city name
 * @returns {Promise<{ lat: number, lon: number, name: string, country: string }>}
 * @throws {CityNotFoundError|NetworkError|InvalidDataError}
 */
async function geocodeCity(city) {
    const url = `${CONFIG.GEO_URL}/direct?q=${encodeURIComponent(city)}&limit=1&appid=${CONFIG.API_KEY}`;

    let response;
    try {
        response = await fetch(url);
    } catch (err) {
        throw new NetworkError(err);
    }

    if (!response.ok) {
        throw new InvalidDataError(`geocoding request failed with status ${response.status}`);
    }

    let data;
    try {
        data = await response.json();
    } catch (err) {
        throw new InvalidDataError("could not parse geocoding response");
    }

    if (!Array.isArray(data) || data.length === 0) {
        throw new CityNotFoundError(city);
    }

    const { lat, lon, name, country } = data[0];

    if (typeof lat !== "number" || typeof lon !== "number") {
        throw new InvalidDataError("geocoding response missing coordinates");
    }

    return { lat, lon, name, country };
}

/**
 * Fetches current weather conditions for a city.
 *
 * In demo mode (no API key) this returns deterministic mock data based on
 * the requested city name, so the UI behaves consistently for testing.
 *
 * @param {string} city - sanitized city name
 * @returns {Promise<Object>} current weather data (OpenWeather "weather" shape)
 * @throws {CityNotFoundError|NetworkError|InvalidDataError}
 */
async function fetchCurrentWeather(city) {
    if (!hasApiKey()) {
        return generateMockWeatherData(city);
    }

    const { lat, lon, name, country } = await geocodeCity(city);
    const url = `${CONFIG.BASE_URL}/weather?lat=${lat}&lon=${lon}&units=${CONFIG.UNITS}&appid=${CONFIG.API_KEY}`;

    let response;
    try {
        response = await fetch(url);
    } catch (err) {
        throw new NetworkError(err);
    }

    if (response.status === 404) {
        throw new CityNotFoundError(city);
    }

    if (!response.ok) {
        throw new InvalidDataError(`current weather request failed with status ${response.status}`);
    }

    let data;
    try {
        data = await response.json();
    } catch (err) {
        throw new InvalidDataError("could not parse current weather response");
    }

    if (!data || !data.main || !data.weather || !data.weather[0]) {
        throw new InvalidDataError("current weather response missing required fields");
    }

    // Normalize resolved name/country onto the payload for downstream use.
    data.resolvedName = name || data.name;
    data.resolvedCountry = country || (data.sys && data.sys.country);
    data.coords = { lat, lon };

    return data;
}

/**
 * Fetches hourly + daily forecast data, along with sunrise/sunset and AQI,
 * using OpenWeather's 5-day/3-hour forecast endpoint, One Call API, and
 * Air Pollution API.
 *
 * In demo mode (no API key) this returns deterministic mock data.
 *
 * @param {string} city - sanitized city name
 * @param {{ lat: number, lon: number }} [coords] - optional pre-resolved coordinates
 * @returns {Promise<Object>} { hourly: [...], daily: [...], current: {...}, airQuality: {...} }
 * @throws {CityNotFoundError|NetworkError|InvalidDataError}
 */
async function fetchForecast(city, coords) {
    if (!hasApiKey()) {
        return generateMockForecast(city);
    }

    let lat, lon;
    if (coords && typeof coords.lat === "number" && typeof coords.lon === "number") {
        lat = coords.lat;
        lon = coords.lon;
    } else {
        const geo = await geocodeCity(city);
        lat = geo.lat;
        lon = geo.lon;
    }

    // 5 day / 3 hour forecast — used for hourly strip and daily aggregation.
    const forecastUrl = `${CONFIG.BASE_URL}/forecast?lat=${lat}&lon=${lon}&units=${CONFIG.UNITS}&appid=${CONFIG.API_KEY}`;

    // Air Pollution API — used for the Air Quality highlight.
    const airUrl = `${CONFIG.BASE_URL.replace("/data/2.5", "")}/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${CONFIG.API_KEY}`;

    let forecastResponse, airResponse;
    try {
        [forecastResponse, airResponse] = await Promise.all([
            fetch(forecastUrl),
            fetch(airUrl)
        ]);
    } catch (err) {
        throw new NetworkError(err);
    }

    if (forecastResponse.status === 404) {
        throw new CityNotFoundError(city);
    }

    if (!forecastResponse.ok) {
        throw new InvalidDataError(`forecast request failed with status ${forecastResponse.status}`);
    }

    let forecastData;
    try {
        forecastData = await forecastResponse.json();
    } catch (err) {
        throw new InvalidDataError("could not parse forecast response");
    }

    if (!forecastData || !Array.isArray(forecastData.list)) {
        throw new InvalidDataError("forecast response missing forecast list");
    }

    let airData = null;
    if (airResponse && airResponse.ok) {
        try {
            airData = await airResponse.json();
        } catch (err) {
            airData = null; // Non-critical — degrade gracefully.
        }
    }

    return {
        forecastList: forecastData.list,
        city: forecastData.city,
        airQuality: airData
    };
}

/* =========================================================================
 * MOCK DATA GENERATORS (Demo Mode)
 * =========================================================================
 * These functions produce deterministic, realistic-looking data so the
 * dashboard is fully interactive before an API key is configured. The
 * shapes loosely mirror what updateCurrentWeather / updateHourlyForecast /
 * updateWeeklyForecast / updateWeatherHighlights expect to consume.
 * ====================================================================== */

/**
 * Produces a deterministic pseudo-random integer in [min, max] seeded by
 * a string (so the same city always yields the same mock values).
 *
 * @param {string} seed
 * @param {number} min
 * @param {number} max
 * @param {number} [salt]
 * @returns {number}
 */
function seededRandom(seed, min, max, salt = 0) {
    let hash = salt;
    for (let i = 0; i < seed.length; i++) {
        hash = (hash * 31 + seed.charCodeAt(i)) % 100000;
    }
    const normalized = (hash % 1000) / 1000;
    return Math.floor(min + normalized * (max - min + 1));
}

/**
 * Generates mock "current weather" data for a city, shaped similarly to
 * the OpenWeather /weather endpoint response (only the fields this app uses).
 *
 * @param {string} city
 * @returns {Object}
 */
function generateMockWeatherData(city) {
    const baseTemp = seededRandom(city, 12, 33, 1);
    const conditions = [
        { description: "Clear Sky", icon: "01d" },
        { description: "Partly Cloudy", icon: "02d" },
        { description: "Scattered Clouds", icon: "03d" },
        { description: "Light Rain", icon: "10d" },
        { description: "Thunderstorm", icon: "11d" },
        { description: "Overcast", icon: "04d" }
    ];
    const condition = conditions[seededRandom(city, 0, conditions.length - 1, 2)];

    return {
        resolvedName: toTitleCase(city),
        resolvedCountry: "",
        coords: { lat: 0, lon: 0 },
        main: {
            temp: baseTemp,
            feels_like: baseTemp + seededRandom(city, -2, 2, 3),
            temp_min: baseTemp - seededRandom(city, 4, 10, 4),
            temp_max: baseTemp + seededRandom(city, 2, 8, 5),
            humidity: seededRandom(city, 30, 85, 6),
            pressure: seededRandom(city, 995, 1025, 7)
        },
        wind: {
            speed: seededRandom(city, 2, 9, 8) // m/s, converted to km/h on display
        },
        visibility: seededRandom(city, 6000, 10000, 9),
        weather: [
            {
                description: condition.description,
                icon: condition.icon
            }
        ],
        sys: {
            sunrise: Math.floor(Date.now() / 1000) - 18000,
            sunset: Math.floor(Date.now() / 1000) + 18000,
            country: ""
        },
        timezone: 0,
        dt: Math.floor(Date.now() / 1000),
        _isMock: true
    };
}

/**
 * Generates mock hourly + daily forecast data, plus mock AQI and UV index.
 *
 * @param {string} city
 * @returns {Object} { hourly: [...], daily: [...], airQuality: {...}, uvIndex: number }
 */
function generateMockForecast(city) {
    const conditions = [
        { description: "Clear Sky", icon: "01d", night: "01n" },
        { description: "Partly Cloudy", icon: "02d", night: "02n" },
        { description: "Scattered Clouds", icon: "03d", night: "03n" },
        { description: "Light Rain", icon: "10d", night: "10n" },
        { description: "Thunderstorm", icon: "11d", night: "11n" },
        { description: "Overcast", icon: "04d", night: "04n" }
    ];

    const baseTemp = seededRandom(city, 12, 33, 1);
    const now = Math.floor(Date.now() / 1000);

    // Hourly: next 6 entries, 3 hours apart (matches OpenWeather's 3-hour cadence).
    const hourly = [];
    for (let i = 0; i < CONFIG.HOURLY_ITEMS; i++) {
        const ts = now + i * 3 * 3600;
        const hourOfDay = new Date(ts * 1000).getUTCHours();
        const isNight = hourOfDay < 6 || hourOfDay >= 19;
        const cond = conditions[seededRandom(city, 0, conditions.length - 1, 10 + i)];

        hourly.push({
            dt: ts,
            temp: baseTemp + seededRandom(city, -4, 4, 20 + i),
            weather: [{
                description: cond.description,
                icon: isNight ? cond.night : cond.icon
            }]
        });
    }

    // Daily: 7 entries, "Today" first.
    const daily = [];
    for (let i = 0; i < CONFIG.WEEKLY_DAYS; i++) {
        const ts = now + i * 86400;
        const cond = conditions[seededRandom(city, 0, conditions.length - 1, 30 + i)];
        const dayMax = baseTemp + seededRandom(city, 1, 8, 40 + i);
        const dayMin = dayMax - seededRandom(city, 4, 12, 50 + i);

        daily.push({
            dt: ts,
            temp: { min: dayMin, max: dayMax },
            weather: [{
                description: cond.description,
                icon: cond.icon
            }]
        });
    }

    return {
        hourly,
        daily,
        airQuality: {
            aqi: seededRandom(city, 1, 5, 60),
            value: seededRandom(city, 15, 95, 61)
        },
        uvIndex: seededRandom(city, 1, 11, 70),
        _isMock: true
    };
}

/**
 * Title-cases a city string for display purposes (e.g. "new york" -> "New York").
 *
 * @param {string} str
 * @returns {string}
 */
function toTitleCase(str) {
    return str
        .toLowerCase()
        .split(" ")
        .map((word) => word.length ? word[0].toUpperCase() + word.slice(1) : word)
        .join(" ");
}
