// Get DOM elements
const cityInput = document.getElementById('city-input');
const getWeatherBtn = document.getElementById('get-weather-btn');
const weatherInfo = document.getElementById('weather-info');
const forecastList = document.getElementById('forecast-list');

// API configuration
const API_KEY = 'c794efe4d161c206a54d82e05c2b4f8d'; 
const WEATHER_API_URL = 'https://api.openweathermap.org/data/2.5/weather';
const FORECAST_API_URL = 'https://api.openweathermap.org/data/2.5/forecast';

// Store current city for forecast fetching
let currentCity = '';

// Event listeners
getWeatherBtn.addEventListener('click', getWeather);
cityInput.addEventListener('keypress', function(event) {
    if (event.key === 'Enter') {
        getWeather();
    }
});

// Main function to get weather data
async function getWeather() {
    const city = cityInput.value.trim();

    // Check if city input is empty
    if (!city) {
        displayError('Please enter a city name.');
        return;
    }

    // Show loading message
    displayLoading();

    try {
        // Make API request for current weather
        const response = await fetch(`${WEATHER_API_URL}?q=${city}&appid=${API_KEY}&units=metric`);

        // Check if response is ok
        if (!response.ok) {
            if (response.status === 404) {
                throw new Error('City not found. Please check the spelling and try again.');
            } else {
                throw new Error('Unable to fetch weather data. Please try again later.');
            }
        }

        // Parse JSON response
        const data = await response.json();

        // Store city for forecast
        currentCity = city;

        // Display weather data
        displayWeather(data);

        // Fetch and display forecast
        await getForecast(data.coord.lat, data.coord.lon);

    } catch (error) {
        // Handle network errors or other issues
        if (error.message.includes('fetch')) {
            displayError('Network error. Please check your internet connection.');
        } else {
            displayError(error.message);
        }
    }
}

// Function to get 7-day forecast
async function getForecast(lat, lon) {
    try {
        const response = await fetch(`${FORECAST_API_URL}?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`);

        if (!response.ok) {
            throw new Error('Unable to fetch forecast data.');
        }

        const data = await response.json();
        displayForecast(data.list);

    } catch (error) {
        console.error('Forecast error:', error);
        // Forecast error won't break the main display
    }
}

// Function to display weather data
function displayWeather(data) {
    const { name: cityName, main: { temp }, weather } = data;
    const description = weather[0].description;
    const icon = weather[0].icon;

    // Create HTML for weather display
    const weatherHTML = `
        <div class="weather-data">
            <img src="https://openweathermap.org/img/wn/${icon}@4x.png" alt="${description}" class="weather-icon">
            <div class="city-name">${cityName}</div>
            <div class="temperature">${Math.round(temp)}°C</div>
            <div class="description">${description}</div>
        </div>
    `;

    // Update the weather info div
    weatherInfo.innerHTML = weatherHTML;
}

// Function to display 7-day forecast
function displayForecast(forecastData) {
    // Get forecast for 8 AM each day (one per 24h period approximately)
    const dailyForecasts = {};

    forecastData.forEach(item => {
        const date = new Date(item.dt * 1000);
        const day = date.toLocaleDateString('en-US', { weekday: 'short' });
        const dateKey = date.toLocaleDateString('en-US');

        // Store one forecast per day (prefer midday forecast around 12:00)
        if (!dailyForecasts[dateKey]) {
            dailyForecasts[dateKey] = {
                day: day,
                temp_max: item.main.temp_max,
                temp_min: item.main.temp_min,
                icon: item.weather[0].icon,
                description: item.weather[0].description
            };
        } else {
            // Update with better temperature data if it's closer to midday
            const hour = date.getHours();
            if (hour >= 10 && hour <= 14) {
                dailyForecasts[dateKey] = {
                    day: day,
                    temp_max: item.main.temp_max,
                    temp_min: item.main.temp_min,
                    icon: item.weather[0].icon,
                    description: item.weather[0].description
                };
            }
        }
    });

    // Convert to array and take first 7 days
    const forecastArray = Object.values(dailyForecasts).slice(0, 7);

    // Create forecast cards HTML
    const forecastHTML = forecastArray.map(forecast => `
        <div class="forecast-card">
            <div class="forecast-day">${forecast.day}</div>
            <img src="https://openweathermap.org/img/wn/${forecast.icon}@2x.png" alt="${forecast.description}" class="forecast-icon">
            <div class="forecast-temp">${Math.round(forecast.temp_max)}°</div>
            <div class="forecast-temp-range">${Math.round(forecast.temp_min)}° low</div>
        </div>
    `).join('');

    forecastList.innerHTML = forecastHTML;
}

// Function to display loading message
function displayLoading() {
    weatherInfo.innerHTML = `
        <div class="loading">
            <span>Loading weather data...</span>
        </div>
    `;
    forecastList.innerHTML = '';
}

// Function to display error messages
function displayError(message) {
    weatherInfo.innerHTML = `<div class="error-message">${message}</div>`;
    forecastList.innerHTML = '';
}