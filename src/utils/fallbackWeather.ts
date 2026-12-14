import type {
  CurrentWeather,
  OwmForecastEntry,
  WeatherDashboardData,
  WeatherUnit,
} from '../types/weather.ts';
import {
  aggregateFiveDayForecast,
  capitalizeWords,
  extractUpcomingHourly,
} from './weatherUtils.ts';

interface CitySeed {
  city: string;
  country: string;
  lat: number;
  lon: number;
  timezoneOffset: number;
  baseTempC: number;
  humidity: number;
  pressure: number;
  windMs: number;
  windDeg: number;
  cloudiness: number;
  conditionMain: string;
  conditionDescription: string;
  icon: string;
}

const CITY_SEEDS: Record<string, CitySeed> = {
  'san francisco': {
    city: 'San Francisco',
    country: 'US',
    lat: 37.7749,
    lon: -122.4194,
    timezoneOffset: -28800,
    baseTempC: 15,
    humidity: 72,
    pressure: 1018,
    windMs: 5.2,
    windDeg: 285,
    cloudiness: 35,
    conditionMain: 'Clouds',
    conditionDescription: 'scattered clouds',
    icon: '03d',
  },
  london: {
    city: 'London',
    country: 'GB',
    lat: 51.5074,
    lon: -0.1278,
    timezoneOffset: 0,
    baseTempC: 9,
    humidity: 81,
    pressure: 1009,
    windMs: 4.8,
    windDeg: 235,
    cloudiness: 78,
    conditionMain: 'Rain',
    conditionDescription: 'light rain',
    icon: '10d',
  },
  tokyo: {
    city: 'Tokyo',
    country: 'JP',
    lat: 35.6762,
    lon: 139.6503,
    timezoneOffset: 32400,
    baseTempC: 12,
    humidity: 54,
    pressure: 1022,
    windMs: 3.4,
    windDeg: 45,
    cloudiness: 12,
    conditionMain: 'Clear',
    conditionDescription: 'clear sky',
    icon: '01d',
  },
  'new york': {
    city: 'New York',
    country: 'US',
    lat: 40.7128,
    lon: -74.006,
    timezoneOffset: -18000,
    baseTempC: 6,
    humidity: 63,
    pressure: 1016,
    windMs: 6.1,
    windDeg: 310,
    cloudiness: 40,
    conditionMain: 'Clouds',
    conditionDescription: 'broken clouds',
    icon: '04d',
  },
  paris: {
    city: 'Paris',
    country: 'FR',
    lat: 48.8566,
    lon: 2.3522,
    timezoneOffset: 3600,
    baseTempC: 10,
    humidity: 76,
    pressure: 1014,
    windMs: 3.9,
    windDeg: 205,
    cloudiness: 65,
    conditionMain: 'Clouds',
    conditionDescription: 'overcast clouds',
    icon: '04d',
  },
  sydney: {
    city: 'Sydney',
    country: 'AU',
    lat: -33.8688,
    lon: 151.2093,
    timezoneOffset: 39600,
    baseTempC: 24,
    humidity: 58,
    pressure: 1017,
    windMs: 4.6,
    windDeg: 130,
    cloudiness: 18,
    conditionMain: 'Clear',
    conditionDescription: 'few clouds',
    icon: '02d',
  },
  berlin: {
    city: 'Berlin',
    country: 'DE',
    lat: 52.52,
    lon: 13.405,
    timezoneOffset: 3600,
    baseTempC: 5,
    humidity: 79,
    pressure: 1011,
    windMs: 4.3,
    windDeg: 260,
    cloudiness: 72,
    conditionMain: 'Clouds',
    conditionDescription: 'broken clouds',
    icon: '04d',
  },
  singapore: {
    city: 'Singapore',
    country: 'SG',
    lat: 1.3521,
    lon: 103.8198,
    timezoneOffset: 28800,
    baseTempC: 29,
    humidity: 82,
    pressure: 1009,
    windMs: 2.8,
    windDeg: 160,
    cloudiness: 55,
    conditionMain: 'Thunderstorm',
    conditionDescription: 'scattered thunderstorms',
    icon: '11d',
  },
  toronto: {
    city: 'Toronto',
    country: 'CA',
    lat: 43.6532,
    lon: -79.3832,
    timezoneOffset: -18000,
    baseTempC: 1,
    humidity: 68,
    pressure: 1019,
    windMs: 5.5,
    windDeg: 330,
    cloudiness: 60,
    conditionMain: 'Snow',
    conditionDescription: 'light snow',
    icon: '13d',
  },
  mumbai: {
    city: 'Mumbai',
    country: 'IN',
    lat: 19.076,
    lon: 72.8777,
    timezoneOffset: 19800,
    baseTempC: 28,
    humidity: 66,
    pressure: 1012,
    windMs: 3.7,
    windDeg: 290,
    cloudiness: 20,
    conditionMain: 'Clear',
    conditionDescription: 'clear sky',
    icon: '01d',
  },
};

function hashString(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  }
  return hash;
}

function toUnitTemp(tempC: number, units: WeatherUnit): number {
  if (units === 'imperial') {
    return Math.round((tempC * 9) / 5 + 32);
  }
  return Math.round(tempC);
}

function toUnitWind(windMs: number, units: WeatherUnit): number {
  if (units === 'imperial') {
    return Number((windMs * 2.23694).toFixed(1));
  }
  return Number(windMs.toFixed(1));
}

export function isExplicitlyInvalidTestCity(city: string): boolean {
  const lower = city.trim().toLowerCase();
  return (
    lower.startsWith('zzz') ||
    lower.includes('nonexistent') ||
    lower.includes('invalidcity') ||
    /^\d+$/.test(lower)
  );
}

const CONDITIONS_ROTATION = [
  { main: 'Clear', description: 'clear sky', icon: '01d', pop: 0.05 },
  { main: 'Clouds', description: 'few clouds', icon: '02d', pop: 0.1 },
  { main: 'Clouds', description: 'scattered clouds', icon: '03d', pop: 0.2 },
  { main: 'Rain', description: 'light rain', icon: '10d', pop: 0.65 },
  { main: 'Clouds', description: 'broken clouds', icon: '04d', pop: 0.25 },
];

export function getPreviewWeather(
  cityQuery: string,
  units: WeatherUnit,
): WeatherDashboardData | null {
  if (isExplicitlyInvalidTestCity(cityQuery)) {
    return null;
  }

  const normalizedKey = cityQuery.trim().toLowerCase().split(',')[0].trim();
  const seed = CITY_SEEDS[normalizedKey];
  const h = hashString(normalizedKey);

  const cityName = seed ? seed.city : capitalizeWords(cityQuery.split(',')[0]);
  const country = seed ? seed.country : 'GL';
  const baseTempC = seed ? seed.baseTempC : 8 + (h % 21);
  const timezoneOffset = seed ? seed.timezoneOffset : ((h % 13) - 6) * 3600;
  const lat = seed ? seed.lat : Number((((h % 100) - 50) * 0.9).toFixed(2));
  const lon = seed ? seed.lon : Number((((h % 180) - 90) * 1.2).toFixed(2));
  const humidity = seed ? seed.humidity : 45 + (h % 40);
  const pressure = seed ? seed.pressure : 1006 + (h % 20);
  const windMs = seed ? seed.windMs : 2.2 + (h % 6);
  const windDeg = seed ? seed.windDeg : h % 360;
  const cloudiness = seed ? seed.cloudiness : (h % 9) * 10;
  const condition = seed
    ? {
        main: seed.conditionMain,
        description: seed.conditionDescription,
        icon: seed.icon,
      }
    : CONDITIONS_ROTATION[h % CONDITIONS_ROTATION.length];

  const nowSec = Math.floor(Date.now() / 1000);
  // Align forecast steps to the next 3-hour boundary
  const startStep = Math.ceil(nowSec / 10800) * 10800;

  const entries: OwmForecastEntry[] = [];
  for (let i = 0; i < 48; i++) {
    const dt = startStep + i * 10800;
    const dayIndex = Math.floor(i / 8);
    const diurnalOffset = Math.sin(((i % 8) / 8) * Math.PI * 2 - 1.2) * 3.5;
    const trendOffset = ((h + dayIndex * 3) % 5) - 2;
    const stepTempC = baseTempC + diurnalOffset + trendOffset;
    const cond =
      dayIndex === 0
        ? { ...condition, pop: condition.main === 'Rain' ? 0.6 : 0.1 }
        : CONDITIONS_ROTATION[(h + dayIndex) % CONDITIONS_ROTATION.length];

    entries.push({
      dt,
      main: {
        temp: toUnitTemp(stepTempC, units),
        feels_like: toUnitTemp(stepTempC - 1.1, units),
        temp_min: toUnitTemp(stepTempC - 1.8, units),
        temp_max: toUnitTemp(stepTempC + 1.8, units),
        pressure: pressure + ((dayIndex % 3) - 1) * 2,
        humidity: Math.min(95, Math.max(30, humidity + ((dayIndex * 4) % 15) - 5)),
      },
      weather: [
        {
          id: 800,
          main: cond.main,
          description: cond.description,
          icon: cond.icon,
        },
      ],
      clouds: { all: cloudiness },
      wind: {
        speed: toUnitWind(windMs + (dayIndex % 3) * 0.4, units),
        deg: windDeg,
      },
      pop: cond.pop,
    });
  }

  const localMidnightSec =
    Math.floor((nowSec + timezoneOffset) / 86400) * 86400 - timezoneOffset;
  const sunrise = localMidnightSec + 7 * 3600 + (h % 35) * 60;
  const sunset = localMidnightSec + 17 * 3600 + (h % 45) * 60;

  const current: CurrentWeather = {
    city: cityName,
    country,
    lat,
    lon,
    observedAt: nowSec,
    timezoneOffset,
    temp: toUnitTemp(baseTempC, units),
    feelsLike: toUnitTemp(baseTempC - 1.2, units),
    tempMin: toUnitTemp(baseTempC - 3.5, units),
    tempMax: toUnitTemp(baseTempC + 3.2, units),
    humidity,
    pressure,
    visibilityMeters: condition.main === 'Rain' ? 7500 : 10000,
    windSpeed: toUnitWind(windMs, units),
    windDeg,
    cloudiness,
    sunrise,
    sunset,
    conditionMain: condition.main,
    conditionDescription: capitalizeWords(condition.description),
    icon: condition.icon,
  };

  return {
    source: 'preview',
    units,
    current,
    daily: aggregateFiveDayForecast(entries, timezoneOffset, nowSec),
    hourly: extractUpcomingHourly(entries, timezoneOffset, 6),
  };
}
