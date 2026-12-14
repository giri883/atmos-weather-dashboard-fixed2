import type {
  CurrentWeather,
  OwmForecastEntry,
  WeatherDashboardData,
  WeatherUnit,
} from '../src/types/weather';
import {
  aggregateFiveDayForecast,
  capitalizeWords,
  extractUpcomingHourly,
  validateCityQuery,
} from '../src/utils/weatherUtils';
import { getPreviewWeather } from '../src/utils/fallbackWeather';

interface OwmCurrentResponse {
  name: string;
  dt: number;
  timezone: number;
  visibility?: number;
  coord: { lat: number; lon: number };
  sys: { country?: string; sunrise: number; sunset: number };
  main: {
    temp: number;
    feels_like: number;
    temp_min: number;
    temp_max: number;
    pressure: number;
    humidity: number;
  };
  wind: { speed: number; deg?: number };
  clouds?: { all: number };
  weather: Array<{
    id: number;
    main: string;
    description: string;
    icon: string;
  }>;
}

interface OwmForecastResponse {
  list: OwmForecastEntry[];
  city: { timezone: number };
}

function getConfiguredApiKey(): string | null {
  const raw = process.env.OPENWEATHERMAP_API_KEY?.trim() ?? '';
  if (!raw || raw.startsWith('MY_') || raw === 'YOUR_API_KEY') return null;
  return raw;
}

async function fetchLiveWeather(
  city: string,
  units: WeatherUnit,
  apiKey: string,
): Promise<WeatherDashboardData> {
  const currentUrl = new URL('https://api.openweathermap.org/data/2.5/weather');
  currentUrl.searchParams.set('q', city);
  currentUrl.searchParams.set('units', units);
  currentUrl.searchParams.set('appid', apiKey);

  const forecastUrl = new URL('https://api.openweathermap.org/data/2.5/forecast');
  forecastUrl.searchParams.set('q', city);
  forecastUrl.searchParams.set('units', units);
  forecastUrl.searchParams.set('appid', apiKey);

  const [currentRes, forecastRes] = await Promise.all([
    fetch(currentUrl.toString(), { signal: AbortSignal.timeout(8000) }),
    fetch(forecastUrl.toString(), { signal: AbortSignal.timeout(8000) }),
  ]);

  if (currentRes.status === 404 || forecastRes.status === 404) {
    const error = new Error('City not found') as Error & { statusCode?: number };
    error.statusCode = 404;
    throw error;
  }
  if (currentRes.status === 401 || forecastRes.status === 401) {
    const error = new Error('Invalid OpenWeatherMap API key configured on server.') as Error & { statusCode?: number };
    error.statusCode = 502;
    throw error;
  }
  if (currentRes.status === 429 || forecastRes.status === 429) {
    const error = new Error('Weather service rate limit reached. Please try again shortly.') as Error & { statusCode?: number };
    error.statusCode = 429;
    throw error;
  }
  if (!currentRes.ok || !forecastRes.ok) {
    const error = new Error('Unable to retrieve weather data right now.') as Error & { statusCode?: number };
    error.statusCode = 502;
    throw error;
  }

  const currentJson = (await currentRes.json()) as OwmCurrentResponse;
  const forecastJson = (await forecastRes.json()) as OwmForecastResponse;
  const weatherMeta = currentJson.weather[0] ?? {
    main: 'Clear',
    description: 'clear sky',
    icon: '01d',
  };
  const timezoneOffset = currentJson.timezone ?? forecastJson.city?.timezone ?? 0;

  const current: CurrentWeather = {
    city: currentJson.name,
    country: currentJson.sys?.country ?? '',
    lat: Number(currentJson.coord.lat.toFixed(2)),
    lon: Number(currentJson.coord.lon.toFixed(2)),
    observedAt: currentJson.dt,
    timezoneOffset,
    temp: Math.round(currentJson.main.temp),
    feelsLike: Math.round(currentJson.main.feels_like),
    tempMin: Math.round(currentJson.main.temp_min),
    tempMax: Math.round(currentJson.main.temp_max),
    humidity: currentJson.main.humidity,
    pressure: currentJson.main.pressure,
    visibilityMeters: currentJson.visibility ?? 10000,
    windSpeed: Number(currentJson.wind.speed.toFixed(1)),
    windDeg: currentJson.wind.deg ?? 0,
    cloudiness: currentJson.clouds?.all ?? 0,
    sunrise: currentJson.sys.sunrise,
    sunset: currentJson.sys.sunset,
    conditionMain: weatherMeta.main,
    conditionDescription: capitalizeWords(weatherMeta.description),
    icon: weatherMeta.icon,
  };

  const entries = Array.isArray(forecastJson.list) ? forecastJson.list : [];
  return {
    source: 'live',
    units,
    current,
    daily: aggregateFiveDayForecast(entries, timezoneOffset, currentJson.dt),
    hourly: extractUpcomingHourly(entries, timezoneOffset, 6),
  };
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  const rawCity = typeof req.query?.city === 'string' ? req.query.city : '';
  const rawUnits = typeof req.query?.units === 'string' ? req.query.units : 'metric';

  if (rawUnits !== 'metric' && rawUnits !== 'imperial') {
    return res.status(400).json({ error: 'Units must be "metric" or "imperial".' });
  }

  const validation = validateCityQuery(rawCity);
  if (!validation.valid) {
    return res.status(400).json({ error: validation.error ?? 'Invalid city name.' });
  }

  const apiKey = getConfiguredApiKey();
  if (!apiKey) {
    const preview = getPreviewWeather(validation.normalized, rawUnits);
    if (!preview) {
      return res.status(404).json({
        error: `No weather data found for "${validation.normalized}". Check the spelling and try again.`,
      });
    }
    return res.status(200).json(preview);
  }

  try {
    const data = await fetchLiveWeather(validation.normalized, rawUnits, apiKey);
    return res.status(200).json(data);
  } catch (error) {
    const status =
      typeof error === 'object' && error !== null && 'statusCode' in error &&
      typeof (error as { statusCode?: unknown }).statusCode === 'number'
        ? (error as { statusCode: number }).statusCode
        : 502;
    const message = status === 404
      ? `No weather data found for "${validation.normalized}". Check the spelling and try again.`
      : error instanceof Error ? error.message : 'Unable to fetch weather data.';
    return res.status(status).json({ error: message });
  }
}
