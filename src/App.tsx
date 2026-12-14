import { AlertCircle, CloudSun, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { CurrentWeatherCard } from './components/CurrentWeatherCard.tsx';
import { ForecastSection } from './components/ForecastSection.tsx';
import { SearchSection } from './components/SearchSection.tsx';
import { WeatherSkeleton } from './components/WeatherSkeleton.tsx';
import type { WeatherDashboardData, WeatherUnit } from './types/weather.ts';
import {
  removeRecentCity,
  updateRecentCities,
  validateCityQuery,
} from './utils/weatherUtils.ts';

const RECENT_CITIES_STORAGE_KEY = 'atmos_recent_cities_v1';
const UNITS_STORAGE_KEY = 'atmos_units_v1';
const DEFAULT_CITY = 'San Francisco';

function loadInitialRecentCities(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_CITIES_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      .slice(0, 5);
  } catch {
    return [];
  }
}

function loadInitialUnits(): WeatherUnit {
  try {
    const raw = localStorage.getItem(UNITS_STORAGE_KEY);
    return raw === 'imperial' ? 'imperial' : 'metric';
  } catch {
    return 'metric';
  }
}

export default function App() {
  const [recentCities, setRecentCities] = useState<string[]>(loadInitialRecentCities);
  const [units, setUnits] = useState<WeatherUnit>(loadInitialUnits);
  const [query, setQuery] = useState<string>('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [weather, setWeather] = useState<WeatherDashboardData | null>(null);
  const [lastRequestedCity, setLastRequestedCity] = useState<string>(() => {
    const saved = loadInitialRecentCities();
    return saved[0] ?? DEFAULT_CITY;
  });

  useEffect(() => {
    try {
      localStorage.setItem(
        RECENT_CITIES_STORAGE_KEY,
        JSON.stringify(recentCities),
      );
    } catch {
      // Ignore storage write errors in private browsing modes
    }
  }, [recentCities]);

  useEffect(() => {
    try {
      localStorage.setItem(UNITS_STORAGE_KEY, units);
    } catch {
      // Ignore storage write errors
    }
  }, [units]);

  const fetchCityWeather = useCallback(
    async (
      cityToFetch: string,
      targetUnits: WeatherUnit,
      recordHistory: boolean,
    ) => {
      setIsLoading(true);
      setApiError(null);
      setLastRequestedCity(cityToFetch);

      try {
        const params = new URLSearchParams({
          city: cityToFetch,
          units: targetUnits,
        });
        const response = await fetch(`/api/weather?${params.toString()}`);
        const payload = (await response.json()) as
          | WeatherDashboardData
          | { error?: string };

        if (!response.ok || !('current' in payload)) {
          const message =
            'error' in payload && typeof payload.error === 'string'
              ? payload.error
              : 'Unable to retrieve weather for that city.';
          setApiError(message);
          return;
        }

        setWeather(payload);
        if (recordHistory) {
          const savedLabel = payload.current.city || cityToFetch;
          setRecentCities((prev) => updateRecentCities(prev, savedLabel, 5));
        }
      } catch {
        setApiError(
          'Network error while connecting to the weather server. Please try again.',
        );
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    const initialCity = recentCities[0] ?? DEFAULT_CITY;
    void fetchCityWeather(initialCity, units, false);
    // Run initial fetch once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = validateCityQuery(query);
    if (!result.valid) {
      setValidationError(result.error ?? 'Please enter a valid city name.');
      return;
    }
    setValidationError(null);
    void fetchCityWeather(result.normalized, units, true);
    setQuery('');
  };

  const handleQueryChange = (value: string) => {
    setQuery(value);
    if (validationError) {
      setValidationError(null);
    }
  };

  const handleUnitsChange = (nextUnits: WeatherUnit) => {
    if (nextUnits === units) return;
    setUnits(nextUnits);
    const activeTarget = weather?.current.city ?? lastRequestedCity;
    void fetchCityWeather(activeTarget, nextUnits, false);
  };

  const handleSelectRecentCity = (city: string) => {
    setValidationError(null);
    void fetchCityWeather(city, units, true);
  };

  const handleRemoveRecentCity = (city: string) => {
    setRecentCities((prev) => removeRecentCity(prev, city));
  };

  const handleRefresh = () => {
    const target = weather?.current.city ?? lastRequestedCity;
    void fetchCityWeather(target, units, false);
  };

  return (
    <div className="min-h-screen flex flex-col text-slate-900">
        <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-md border-b border-slate-200/80">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-8">
            <a
              href="/"
              className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 rounded"
            >
              <CloudSun aria-hidden="true" className="h-5 w-5 text-sky-700" />
              <span>Atmos Forecast</span>
            </a>

            <button
              type="button"
              onClick={handleRefresh}
              disabled={isLoading}
              className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 active:scale-[0.98] disabled:opacity-60 transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-600"
            >
              <RefreshCw
                aria-hidden="true"
                className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`}
              />
              <span>Refresh</span>
            </button>
          </div>
        </header>

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
          <SearchSection
            query={query}
            onQueryChange={handleQueryChange}
            onSubmit={handleSubmit}
            validationError={validationError}
            isLoading={isLoading}
            units={units}
            onUnitsChange={handleUnitsChange}
            recentCities={recentCities}
            activeCity={weather?.current.city ?? null}
            onSelectCity={handleSelectRecentCity}
            onRemoveCity={handleRemoveRecentCity}
          />

          {apiError && (
            <div
              role="alert"
              className="bg-red-50 border border-red-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-start gap-3">
                <AlertCircle
                  aria-hidden="true"
                  className="h-5 w-5 text-red-700 shrink-0 mt-0.5"
                />
                <div>
                  <p className="text-sm font-semibold text-red-900">
                    Unable to load weather
                  </p>
                  <p className="text-xs sm:text-sm text-red-800 mt-0.5">
                    {apiError}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setApiError(null)}
                className="self-start sm:self-center min-h-[36px] px-3.5 py-1.5 rounded-lg border border-red-200 bg-white text-xs font-semibold text-red-800 hover:bg-red-100/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {isLoading && !weather ? (
            <WeatherSkeleton />
          ) : weather ? (
            <div
              key={`${weather.current.city}-${weather.units}`}
              className="space-y-6 weather-panel-enter"
            >
              <CurrentWeatherCard
                current={weather.current}
                units={weather.units}
              />
              <ForecastSection
                daily={weather.daily}
                hourly={weather.hourly}
                units={weather.units}
              />
            </div>
          ) : (
            <section className="bg-white border border-slate-200 rounded-xl p-8 text-center">
              <h2 className="text-lg font-semibold text-slate-900">
                Search for a city
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Enter any city name above to view current conditions and a 5-day
                forecast.
              </p>
            </section>
          )}
        </main>

        <footer className="border-t border-slate-200 bg-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500">
            <span>
              Weather data formatted for OpenWeatherMap API
              {weather?.source === 'preview'
                ? ' · Preview mode (set OPENWEATHERMAP_API_KEY on server for live readings)'
                : ''}
            </span>
            <span>Last 5 searched cities saved locally</span>
          </div>
        </footer>
    </div>
  );
}
