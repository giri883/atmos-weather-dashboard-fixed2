import type {
  DailyForecastItem,
  HourlyForecastItem,
  OwmForecastEntry,
  WeatherUnit,
} from '../types/weather.ts';

const CITY_QUERY_REGEX = /^[\p{L}\p{M}0-9\s.,'-]+$/u;

export function normalizeCityName(city: string): string {
  return city.trim().replace(/\s+/g, ' ');
}

export function validateCityQuery(rawCity: string): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  const normalized = normalizeCityName(rawCity);
  if (!normalized) {
    return {
      valid: false,
      normalized: '',
      error: 'Please enter a city name to search.',
    };
  }
  if (normalized.length < 2 || normalized.length > 80) {
    return {
      valid: false,
      normalized,
      error: 'City name must be between 2 and 80 characters.',
    };
  }
  if (!CITY_QUERY_REGEX.test(normalized)) {
    return {
      valid: false,
      normalized,
      error: 'City name contains unsupported characters.',
    };
  }
  return { valid: true, normalized };
}

export function updateRecentCities(
  history: string[],
  city: string,
  maxItems = 5,
): string[] {
  const normalized = normalizeCityName(city);
  if (!normalized) {
    return history.slice(0, maxItems);
  }
  const lower = normalized.toLowerCase();
  const filtered = history.filter((item) => item.trim().toLowerCase() !== lower);
  return [normalized, ...filtered].slice(0, maxItems);
}

export function removeRecentCity(history: string[], city: string): string[] {
  const lower = normalizeCityName(city).toLowerCase();
  return history.filter((item) => item.trim().toLowerCase() !== lower);
}

function getLocalDateParts(unixSeconds: number, timezoneOffsetSeconds: number) {
  const shiftedMs = (unixSeconds + timezoneOffsetSeconds) * 1000;
  const date = new Date(shiftedMs);
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  const day = date.getUTCDate();
  const hour = date.getUTCHours();
  const minute = date.getUTCMinutes();
  const weekday = date.getUTCDay();
  const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  return { year, month, day, hour, minute, weekday, dateKey };
}

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function formatLocalTime(
  unixSeconds: number,
  timezoneOffsetSeconds: number,
): string {
  const { hour, minute } = getLocalDateParts(unixSeconds, timezoneOffsetSeconds);
  const period = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${hour12}:${String(minute).padStart(2, '0')} ${period}`;
}

export function formatLocalDateTime(
  unixSeconds: number,
  timezoneOffsetSeconds: number,
): string {
  const { weekday, month, day } = getLocalDateParts(
    unixSeconds,
    timezoneOffsetSeconds,
  );
  return `${WEEKDAY_SHORT[weekday]}, ${MONTH_SHORT[month]} ${day} · ${formatLocalTime(unixSeconds, timezoneOffsetSeconds)}`;
}

export function formatWindDirection(degrees: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const normalized = ((degrees % 360) + 360) % 360;
  const index = Math.round(normalized / 45) % 8;
  return dirs[index];
}

function mapEntryToHourly(
  entry: OwmForecastEntry,
  timezoneOffsetSeconds: number,
): HourlyForecastItem {
  const weatherInfo = entry.weather[0] ?? {
    main: 'Clear',
    description: 'clear sky',
    icon: '01d',
  };
  return {
    dt: entry.dt,
    timeLabel: formatLocalTime(entry.dt, timezoneOffsetSeconds),
    temp: Math.round(entry.main.temp),
    feelsLike: Math.round(entry.main.feels_like),
    humidity: entry.main.humidity,
    windSpeed: Number(entry.wind.speed.toFixed(1)),
    precipChance: Math.round((entry.pop ?? 0) * 100),
    conditionMain: weatherInfo.main,
    conditionDescription: capitalizeWords(
      weatherInfo.description ?? weatherInfo.main,
    ),
    icon: weatherInfo.icon,
  };
}

export function aggregateFiveDayForecast(
  entries: OwmForecastEntry[],
  timezoneOffsetSeconds: number,
  referenceNowSeconds = Math.floor(Date.now() / 1000),
): DailyForecastItem[] {
  if (!entries.length) {
    return [];
  }

  const todayKey = getLocalDateParts(
    referenceNowSeconds,
    timezoneOffsetSeconds,
  ).dateKey;

  const grouped = new Map<string, OwmForecastEntry[]>();
  for (const entry of entries) {
    const { dateKey } = getLocalDateParts(entry.dt, timezoneOffsetSeconds);
    const list = grouped.get(dateKey);
    if (list) {
      list.push(entry);
    } else {
      grouped.set(dateKey, [entry]);
    }
  }

  const allKeys = Array.from(grouped.keys()).sort();
  const futureKeys = allKeys.filter((k) => k > todayKey);
  const selectedKeys =
    futureKeys.length >= 5 ? futureKeys.slice(0, 5) : allKeys.slice(0, 5);

  return selectedKeys.map((dateKey, idx) => {
    const dayEntries = grouped.get(dateKey) ?? [];
    let tempMin = Infinity;
    let tempMax = -Infinity;
    let humiditySum = 0;
    let windSum = 0;
    let maxPop = 0;

    let repEntry = dayEntries[0];
    let bestHourDiff = Infinity;

    for (const item of dayEntries) {
      tempMin = Math.min(tempMin, item.main.temp_min, item.main.temp);
      tempMax = Math.max(tempMax, item.main.temp_max, item.main.temp);
      humiditySum += item.main.humidity;
      windSum += item.wind.speed;
      maxPop = Math.max(maxPop, item.pop ?? 0);

      const { hour } = getLocalDateParts(item.dt, timezoneOffsetSeconds);
      const diff = Math.abs(hour - 12);
      if (diff < bestHourDiff) {
        bestHourDiff = diff;
        repEntry = item;
      }
    }

    const parts = getLocalDateParts(repEntry.dt, timezoneOffsetSeconds);
    const dayLabel =
      dateKey === todayKey && idx === 0 ? 'Today' : WEEKDAY_SHORT[parts.weekday];
    const dateLabel = `${MONTH_SHORT[parts.month]} ${parts.day}`;
    const weatherInfo = repEntry.weather[0] ?? {
      main: 'Clear',
      description: 'clear sky',
      icon: '01d',
    };

    return {
      dateKey,
      dayLabel,
      dateLabel,
      tempMin: Math.round(tempMin),
      tempMax: Math.round(tempMax),
      humidity: Math.round(humiditySum / dayEntries.length),
      windSpeed: Number((windSum / dayEntries.length).toFixed(1)),
      precipChance: Math.round(maxPop * 100),
      conditionMain: weatherInfo.main,
      conditionDescription: capitalizeWords(weatherInfo.description),
      icon: weatherInfo.icon.replace('n', 'd'),
      hourlySlots: dayEntries.map((item) =>
        mapEntryToHourly(item, timezoneOffsetSeconds),
      ),
    };
  });
}

export function extractUpcomingHourly(
  entries: OwmForecastEntry[],
  timezoneOffsetSeconds: number,
  count = 6,
): HourlyForecastItem[] {
  return entries
    .slice(0, count)
    .map((entry) => mapEntryToHourly(entry, timezoneOffsetSeconds));
}

export function capitalizeWords(value: string): string {
  return value
    .trim()
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export function formatSpeedUnit(units: WeatherUnit): string {
  return units === 'imperial' ? 'mph' : 'm/s';
}

export function formatTempUnit(units: WeatherUnit): string {
  return units === 'imperial' ? '°F' : '°C';
}
