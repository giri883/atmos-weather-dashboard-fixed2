import { MapPin, Search, X } from 'lucide-react';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import type { WeatherUnit } from '../types/weather.ts';

const SUGGESTED_CITIES = [
  'Tokyo',
  'London',
  'New York',
  'Paris',
  'Sydney',
  'San Francisco',
  'Berlin',
  'Singapore',
  'Toronto',
  'Mumbai',
];

interface SearchSectionProps {
  query: string;
  onQueryChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  validationError: string | null;
  isLoading: boolean;
  units: WeatherUnit;
  onUnitsChange: (units: WeatherUnit) => void;
  recentCities: string[];
  activeCity: string | null;
  onSelectCity: (city: string) => void;
  onRemoveCity: (city: string) => void;
}

export function SearchSection({
  query,
  onQueryChange,
  onSubmit,
  validationError,
  isLoading,
  units,
  onUnitsChange,
  recentCities,
  activeCity,
  onSelectCity,
  onRemoveCity,
}: SearchSectionProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);

  const suggestions = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    const seen = new Set<string>();
    const combined: Array<{ name: string; source: 'recent' | 'popular' }> = [];

    for (const city of recentCities) {
      const lower = city.toLowerCase();
      if (!seen.has(lower)) {
        seen.add(lower);
        combined.push({ name: city, source: 'recent' });
      }
    }
    for (const city of SUGGESTED_CITIES) {
      const lower = city.toLowerCase();
      if (!seen.has(lower)) {
        seen.add(lower);
        combined.push({ name: city, source: 'popular' });
      }
    }

    const filtered = trimmed
      ? combined.filter((item) => item.name.toLowerCase().includes(trimmed))
      : combined;

    return filtered.slice(0, 6);
  }, [query, recentCities]);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
        setHighlightedIndex(-1);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleChooseSuggestion = (cityName: string) => {
    setIsOpen(false);
    setHighlightedIndex(-1);
    onQueryChange('');
    onSelectCity(cityName);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen || suggestions.length === 0) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setHighlightedIndex((prev) => (prev + 1) % suggestions.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setHighlightedIndex((prev) =>
        prev <= 0 ? suggestions.length - 1 : prev - 1,
      );
    } else if (event.key === 'Escape') {
      setIsOpen(false);
      setHighlightedIndex(-1);
    } else if (event.key === 'Enter' && highlightedIndex >= 0) {
      event.preventDefault();
      handleChooseSuggestion(suggestions[highlightedIndex].name);
    }
  };

  return (
    <section aria-label="City search and recent cities" className="space-y-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div ref={containerRef} className="relative flex-1 max-w-2xl">
          <form
            onSubmit={(e) => {
              setIsOpen(false);
              onSubmit(e);
            }}
            noValidate
            role="search"
            aria-label="Search city weather"
          >
            <label htmlFor="city-search-input" className="sr-only">
              City name
            </label>
            <div className="flex items-stretch gap-2">
              <div className="relative flex-1">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                />
                <input
                  id="city-search-input"
                  type="text"
                  value={query}
                  onFocus={() => setIsOpen(true)}
                  onChange={(e) => {
                    onQueryChange(e.target.value);
                    setIsOpen(true);
                    setHighlightedIndex(-1);
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder="Search city (e.g., Tokyo, London)"
                  autoComplete="off"
                  aria-expanded={isOpen && suggestions.length > 0}
                  aria-controls="city-suggestions-listbox"
                  aria-invalid={Boolean(validationError)}
                  aria-describedby={
                    validationError ? 'city-search-error' : undefined
                  }
                  className={`w-full min-h-[44px] rounded-xl bg-white pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 border shadow-[0_2px_10px_-4px_rgba(15,23,42,0.07)] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-600/30 ${
                    validationError
                      ? 'border-red-500 focus:border-red-600'
                      : 'border-slate-200/90 focus:border-sky-600'
                  }`}
                />
              </div>
              <button
                type="submit"
                disabled={isLoading}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-sky-700 text-white text-sm font-semibold shadow-xs hover:bg-sky-800 active:scale-[0.99] disabled:opacity-60 transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 focus-visible:ring-offset-2"
              >
                {isLoading ? 'Searching...' : 'Search'}
              </button>
            </div>
            {validationError && (
              <p
                id="city-search-error"
                role="alert"
                className="mt-2 text-xs font-medium text-red-700"
              >
                {validationError}
              </p>
            )}
          </form>

          {isOpen && suggestions.length > 0 && (
            <ul
              id="city-suggestions-listbox"
              role="listbox"
              aria-label="City suggestions"
              className="absolute left-0 right-24 mt-1.5 z-20 bg-white border border-slate-200 rounded-xl shadow-md py-1.5 overflow-hidden"
            >
              {suggestions.map((item, idx) => {
                const isHighlighted = idx === highlightedIndex;
                return (
                  <li
                    key={item.name}
                    role="option"
                    aria-selected={isHighlighted}
                  >
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => handleChooseSuggestion(item.name)}
                      onMouseEnter={() => setHighlightedIndex(idx)}
                      className={`w-full px-3.5 py-2 text-left text-sm flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                        isHighlighted
                          ? 'bg-sky-50 text-sky-900'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2 font-medium">
                        <MapPin
                          aria-hidden="true"
                          className="h-3.5 w-3.5 text-slate-400"
                        />
                        {item.name}
                      </span>
                      <span className="text-xs text-slate-400">
                        {item.source === 'recent' ? 'Recent' : 'Popular'}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div
          role="group"
          aria-label="Temperature units"
          className="inline-flex items-center self-start p-1 rounded-lg bg-slate-200/80 border border-slate-200 shrink-0"
        >
          <button
            type="button"
            onClick={() => onUnitsChange('metric')}
            aria-pressed={units === 'metric'}
            className={`min-h-[36px] px-3.5 py-1.5 rounded-md text-xs font-semibold tabular-nums transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 ${
              units === 'metric'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            °C Metric
          </button>
          <button
            type="button"
            onClick={() => onUnitsChange('imperial')}
            aria-pressed={units === 'imperial'}
            className={`min-h-[36px] px-3.5 py-1.5 rounded-md text-xs font-semibold tabular-nums transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 ${
              units === 'imperial'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            °F Imperial
          </button>
        </div>
      </div>

      {recentCities.length > 0 ? (
        <div
          aria-label="Recently searched cities"
          className="flex flex-wrap items-center gap-2 pt-1"
        >
          <span className="text-xs font-medium text-slate-500 mr-1 whitespace-nowrap">
            Recent cities
          </span>
          {recentCities.map((city) => {
            const isActive =
              activeCity?.toLowerCase() === city.toLowerCase();
            return (
              <div
                key={city}
                className={`inline-flex items-center rounded-lg border transition-all duration-150 ${
                  isActive
                    ? 'bg-sky-50 border-sky-400 text-sky-900 shadow-xs'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-sky-300 hover:-translate-y-0.5'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectCity(city)}
                  className="min-h-[36px] pl-3 pr-2 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 rounded-l-lg"
                >
                  {city}
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveCity(city)}
                  aria-label={`Remove ${city} from recent searches`}
                  className="min-h-[36px] min-w-[32px] inline-flex items-center justify-center pr-2 pl-1 text-slate-400 hover:text-slate-700 cursor-pointer rounded-r-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-600"
                >
                  <X aria-hidden="true" className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <div
          aria-label="Quick explore cities"
          className="flex flex-wrap items-center gap-2 pt-1"
        >
          <span className="text-xs font-medium text-slate-500 mr-1 whitespace-nowrap">
            Explore cities
          </span>
          {SUGGESTED_CITIES.slice(0, 5).map((city) => (
            <button
              key={city}
              type="button"
              onClick={() => onSelectCity(city)}
              className="min-h-[36px] px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-700 hover:border-sky-300 hover:text-sky-900 hover:-translate-y-0.5 transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-600"
            >
              {city}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
