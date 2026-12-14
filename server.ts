import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import type {
  CurrentWeather,
  OwmForecastEntry,
  WeatherDashboardData,
  WeatherUnit,
} from './src/types/weather.ts';
import { getPreviewWeather } from './src/utils/fallbackWeather.ts';
import {
  aggregateFiveDayForecast,
  capitalizeWords,
  extractUpcomingHourly,
  validateCityQuery,
} from './src/utils/weatherUtils.ts';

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
  city: {
    timezone: number;
  };
}

function getConfiguredApiKey(): string | null {
  const raw = process.env.OPENWEATHERMAP_API_KEY?.trim() ?? '';
  if (!raw || raw.startsWith('MY_') || raw === 'YOUR_API_KEY') {
    return null;
  }
  return raw;
}

async function fetchOpenWeatherMap(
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
    const err = new Error('City not found');
    (err as Error & { statusCode?: number }).statusCode = 404;
    throw err;
  }

  if (currentRes.status === 401 || forecastRes.status === 401) {
    const err = new Error('Invalid OpenWeatherMap API key configured on server.');
    (err as Error & { statusCode?: number }).statusCode = 502;
    throw err;
  }

  if (currentRes.status === 429 || forecastRes.status === 429) {
    const err = new Error('Weather service rate limit reached. Please try again shortly.');
    (err as Error & { statusCode?: number }).statusCode = 429;
    throw err;
  }

  if (!currentRes.ok || !forecastRes.ok) {
    const err = new Error('Unable to retrieve weather data right now.');
    (err as Error & { statusCode?: number }).statusCode = 502;
    throw err;
  }

  const currentJson = (await currentRes.json()) as OwmCurrentResponse;
  const forecastJson = (await forecastRes.json()) as OwmForecastResponse;
  const weatherMeta = currentJson.weather[0] ?? {
    main: 'Clear',
    description: 'clear sky',
    icon: '01d',
  };

  const timezoneOffset =
    currentJson.timezone ?? forecastJson.city?.timezone ?? 0;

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

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      hasApiKey: Boolean(getConfiguredApiKey()),
    });
  });

  app.get('/api/weather', async (req, res) => {
    const rawCity = typeof req.query.city === 'string' ? req.query.city : '';
    const rawUnits = typeof req.query.units === 'string' ? req.query.units : 'metric';

    if (rawUnits !== 'metric' && rawUnits !== 'imperial') {
      res.status(400).json({ error: 'Units must be "metric" or "imperial".' });
      return;
    }

    const validation = validateCityQuery(rawCity);
    if (!validation.valid) {
      res.status(400).json({ error: validation.error ?? 'Invalid city name.' });
      return;
    }

    const apiKey = getConfiguredApiKey();
    if (!apiKey) {
      const preview = getPreviewWeather(validation.normalized, rawUnits);
      if (!preview) {
        res.status(404).json({
          error: `No weather data found for "${validation.normalized}". Check the spelling and try again.`,
        });
        return;
      }
      res.json(preview);
      return;
    }

    try {
      const data = await fetchOpenWeatherMap(
        validation.normalized,
        rawUnits,
        apiKey,
      );
      res.json(data);
    } catch (error) {
      const status =
        typeof error === 'object' &&
        error !== null &&
        'statusCode' in error &&
        typeof (error as { statusCode?: unknown }).statusCode === 'number'
          ? (error as { statusCode: number }).statusCode
          : 502;
      const message =
        status === 404
          ? `No weather data found for "${validation.normalized}". Check the spelling and try again.`
          : error instanceof Error
            ? error.message
            : 'Unable to fetch weather data.';
      res.status(status).json({ error: message });
    }
  });

  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build artifacts not found.');
      }
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Weather dashboard server listening on port ${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err instanceof Error ? err.message : err);
  process.exit(1);
});
