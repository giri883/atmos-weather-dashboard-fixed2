import { useState } from 'react';
import type { CurrentWeather, WeatherUnit } from '../types/weather.ts';
import {
  formatLocalDateTime,
  formatLocalTime,
  formatSpeedUnit,
  formatTempUnit,
  formatWindDirection,
} from '../utils/weatherUtils.ts';
import { WeatherIcon } from './WeatherIcon.tsx';

interface CurrentWeatherCardProps {
  current: CurrentWeather;
  units: WeatherUnit;
}

type MetricKey =
  | 'humidity'
  | 'wind'
  | 'pressure'
  | 'visibility'
  | 'sunrise'
  | 'sunset';

function describeWindBeaufort(windSpeed: number, units: WeatherUnit): string {
  const speedMs = units === 'imperial' ? windSpeed / 2.23694 : windSpeed;
  if (speedMs < 1.5) return 'Calm air';
  if (speedMs < 5.5) return 'Light to gentle breeze';
  if (speedMs < 10.8) return 'Moderate to fresh breeze';
  if (speedMs < 17.2) return 'Strong breeze';
  return 'High wind';
}

function getHeroAtmosphere(icon: string): {
  surfaceClass: string;
  glowStyle: string;
} {
  const code = icon.slice(0, 2);
  const isNight = icon.endsWith('n');

  if (isNight) {
    return {
      surfaceClass:
        'bg-gradient-to-br from-[#0B172A] via-[#13294B] to-[#1D3B63] border-slate-800/70',
      glowStyle:
        'radial-gradient(280px circle at 88% 18%, rgba(148, 197, 255, 0.18), transparent 70%)',
    };
  }
  if (code === '01' || code === '02') {
    return {
      surfaceClass:
        'bg-gradient-to-br from-[#0B4A6F] via-[#0369A1] to-[#0284C7] border-sky-700/60',
      glowStyle:
        'radial-gradient(300px circle at 88% 16%, rgba(253, 224, 71, 0.22), transparent 70%)',
    };
  }
  if (code === '09' || code === '10' || code === '11') {
    return {
      surfaceClass:
        'bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#1E3A5F] border-slate-700/70',
      glowStyle:
        'radial-gradient(280px circle at 85% 20%, rgba(56, 189, 248, 0.16), transparent 70%)',
    };
  }
  return {
    surfaceClass:
      'bg-gradient-to-br from-[#1E293B] via-[#334155] to-[#475569] border-slate-600/60',
    glowStyle:
      'radial-gradient(280px circle at 86% 18%, rgba(226, 232, 240, 0.14), transparent 70%)',
  };
}

export function CurrentWeatherCard({
  current,
  units,
}: CurrentWeatherCardProps) {
  const [selectedMetric, setSelectedMetric] = useState<MetricKey | null>(null);
  const tempUnit = formatTempUnit(units);
  const speedUnit = formatSpeedUnit(units);
  const visibilityKm = Number((current.visibilityMeters / 1000).toFixed(1));
  const windDir = formatWindDirection(current.windDeg);
  const atmosphere = getHeroAtmosphere(current.icon);

  const rangeSpan = Math.max(current.tempMax - current.tempMin, 1);
  const currentTempPct = Math.min(
    100,
    Math.max(0, ((current.temp - current.tempMin) / rangeSpan) * 100),
  );

  const pressurePct = Math.min(
    100,
    Math.max(0, ((current.pressure - 980) / (1040 - 980)) * 100),
  );

  const visibilityPct = Math.min(100, Math.max(5, (visibilityKm / 10) * 100));

  const daylightDuration = Math.max(current.sunset - current.sunrise, 1);
  const sunProgress = Math.min(
    1,
    Math.max(0, (current.observedAt - current.sunrise) / daylightDuration),
  );
  const isDaytime =
    current.observedAt >= current.sunrise &&
    current.observedAt <= current.sunset;
  const sunAngle = Math.PI * (1 - sunProgress);
  const sunDotX = 36 + 24 * Math.cos(sunAngle);
  const sunDotY = 26 - 18 * Math.sin(sunAngle);

  const metrics: Array<{
    key: MetricKey;
    label: string;
    value: string;
    detail: string;
    insight: string;
  }> = [
    {
      key: 'humidity',
      label: 'Humidity',
      value: `${current.humidity}%`,
      detail: current.humidity >= 70 ? 'Humid air' : 'Comfortable',
      insight:
        current.humidity >= 75
          ? `Relative humidity is ${current.humidity}%, which makes the air feel slightly heavier.`
          : current.humidity <= 35
            ? `Relative humidity is low at ${current.humidity}%, indicating dry atmospheric conditions.`
            : `Relative humidity is balanced at ${current.humidity}%, offering comfortable outdoor conditions.`,
    },
    {
      key: 'wind',
      label: 'Wind',
      value: `${current.windSpeed} ${speedUnit}`,
      detail: `Direction ${windDir} (${current.windDeg}°)`,
      insight: `${describeWindBeaufort(current.windSpeed, units)} blowing from ${windDir} (${current.windDeg}°) at ${current.windSpeed} ${speedUnit}.`,
    },
    {
      key: 'pressure',
      label: 'Pressure',
      value: `${current.pressure} hPa`,
      detail: current.pressure >= 1013 ? 'High pressure' : 'Low pressure',
      insight:
        current.pressure >= 1016
          ? `Barometric pressure at ${current.pressure} hPa generally signals calmer, settled skies.`
          : current.pressure <= 1008
            ? `Lower pressure at ${current.pressure} hPa is often associated with cloud buildup or precipitation.`
            : `Near-standard sea-level pressure at ${current.pressure} hPa indicates steady local conditions.`,
    },
    {
      key: 'visibility',
      label: 'Visibility',
      value: `${visibilityKm.toFixed(1)} km`,
      detail: `${current.cloudiness}% cloud cover`,
      insight: `Horizontal visibility reaches ${visibilityKm.toFixed(1)} km with ${current.cloudiness}% sky cloud coverage.`,
    },
    {
      key: 'sunrise',
      label: 'Sunrise',
      value: formatLocalTime(current.sunrise, current.timezoneOffset),
      detail: isDaytime ? 'Sun above horizon' : 'Before daylight',
      insight: `First daylight in ${current.city} begins around ${formatLocalTime(current.sunrise, current.timezoneOffset)} local time.`,
    },
    {
      key: 'sunset',
      label: 'Sunset',
      value: formatLocalTime(current.sunset, current.timezoneOffset),
      detail: isDaytime ? 'Daylight active' : 'After dusk',
      insight: `Daylight ends in ${current.city} around ${formatLocalTime(current.sunset, current.timezoneOffset)} local time.`,
    },
  ];

  const activeMetric = metrics.find((m) => m.key === selectedMetric) ?? null;

  return (
    <section
      aria-label={`Current weather in ${current.city}`}
      className="space-y-3"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div
          className={`lg:col-span-5 relative overflow-hidden rounded-2xl border p-6 text-white shadow-[0_12px_32px_-12px_rgba(15,23,42,0.38)] flex flex-col justify-between ${atmosphere.surfaceClass}`}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{ backgroundImage: atmosphere.glowStyle }}
          />

          <div className="relative z-10">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white truncate">
                  {current.city}
                  {current.country ? `, ${current.country}` : ''}
                </h1>
                <p className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs sm:text-sm text-sky-100/80">
                  <span className="whitespace-nowrap">
                    {formatLocalDateTime(
                      current.observedAt,
                      current.timezoneOffset,
                    )}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums whitespace-nowrap">
                    {current.lat}°, {current.lon}°
                  </span>
                </p>
              </div>
              <div className="shrink-0">
                <WeatherIcon
                  icon={current.icon}
                  label={current.conditionDescription}
                  size={64}
                  variant="hero"
                />
              </div>
            </div>

            <div className="mt-6 flex items-baseline justify-between gap-4">
              <span
                data-testid="current-temp"
                className="font-display text-6xl sm:text-7xl font-bold tracking-tight text-white tabular-nums leading-none"
              >
                {current.temp}
                <span className="text-3xl sm:text-4xl font-semibold text-sky-100/75 ml-0.5">
                  {tempUnit}
                </span>
              </span>
              <span className="text-sm sm:text-base font-medium text-sky-100/90 text-right">
                {current.conditionDescription}
              </span>
            </div>
          </div>

          <div className="relative z-10 mt-6 pt-4 border-t border-white/15 space-y-3">
            <div className="flex items-center justify-between text-xs text-sky-100/85 tabular-nums">
              <span>
                Feels like {current.feelsLike}
                {tempUnit}
              </span>
              <span>
                L: {current.tempMin}° · H: {current.tempMax}°
              </span>
            </div>
            <div
              aria-hidden="true"
              className="relative h-1.5 w-full rounded-full bg-white/20"
            >
              <div
                className="absolute inset-y-0 left-0 right-0 rounded-full opacity-85"
                style={{
                  background:
                    'linear-gradient(90deg, rgba(125,211,252,0.85) 0%, rgba(253,224,71,0.9) 100%)',
                }}
              />
              <span
                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-3 w-3 rounded-full bg-white shadow-sm ring-2 ring-slate-900/30"
                style={{ left: `${currentTempPct}%` }}
              />
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-4">
          {metrics.map((metric) => {
            const isSelected = selectedMetric === metric.key;
            return (
              <button
                key={metric.key}
                type="button"
                onClick={() =>
                  setSelectedMetric((prev) =>
                    prev === metric.key ? null : metric.key,
                  )
                }
                aria-pressed={isSelected}
                className={`text-left rounded-2xl p-5 flex flex-col justify-between transition-all duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 active:scale-[0.99] ${
                  isSelected
                    ? 'bg-sky-50/85 border border-sky-600 ring-1 ring-sky-600/20 shadow-sm'
                    : 'surface-card hover:-translate-y-0.5 hover:border-sky-300'
                }`}
              >
                <div className="flex items-center justify-between w-full gap-2">
                  <span className="text-xs font-medium text-slate-500">
                    {metric.label}
                  </span>

                  {metric.key === 'wind' && (
                    <svg
                      width="24"
                      height="24"
                      viewBox="0 0 24 24"
                      fill="none"
                      aria-hidden="true"
                      className="text-slate-300 shrink-0"
                    >
                      <circle
                        cx="12"
                        cy="12"
                        r="9.5"
                        stroke="currentColor"
                        strokeWidth="1.5"
                      />
                      <path
                        d="M12 2.5V4M12 20V21.5M2.5 12H4M20 12H21.5"
                        stroke="#94A3B8"
                        strokeWidth="1.2"
                        strokeLinecap="round"
                      />
                      <g
                        transform={`rotate(${current.windDeg} 12 12)`}
                        className="transition-transform duration-300"
                      >
                        <path
                          d="M12 5L14.5 14L12 12.2L9.5 14L12 5Z"
                          fill="#0284C7"
                        />
                      </g>
                    </svg>
                  )}

                  {(metric.key === 'sunrise' || metric.key === 'sunset') && (
                    <svg
                      width="40"
                      height="24"
                      viewBox="0 0 72 32"
                      fill="none"
                      aria-hidden="true"
                      className="shrink-0"
                    >
                      <line
                        x1="6"
                        y1="26"
                        x2="66"
                        y2="26"
                        stroke="#CBD5E1"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                      />
                      <path
                        d="M12 26 A24 18 0 0 1 60 26"
                        stroke="#E2E8F0"
                        strokeWidth="2"
                        strokeDasharray="3 3"
                      />
                      {isDaytime ? (
                        <circle
                          cx={sunDotX}
                          cy={sunDotY}
                          r="3.5"
                          fill="#F59E0B"
                          stroke="#FFFFFF"
                          strokeWidth="1.5"
                        />
                      ) : (
                        <circle
                          cx={metric.key === 'sunrise' ? 12 : 60}
                          cy="26"
                          r="3"
                          fill={metric.key === 'sunrise' ? '#F59E0B' : '#64748B'}
                        />
                      )}
                    </svg>
                  )}
                </div>

                <div className="mt-3 space-y-2 w-full">
                  <div>
                    <p className="font-mono text-xl sm:text-2xl font-semibold text-slate-900 tabular-nums">
                      {metric.value}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {metric.detail}
                    </p>
                  </div>

                  {metric.key === 'humidity' && (
                    <div
                      aria-hidden="true"
                      className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden"
                    >
                      <div
                        className="h-full rounded-full bg-sky-600 transition-all duration-300"
                        style={{ width: `${current.humidity}%` }}
                      />
                    </div>
                  )}

                  {metric.key === 'pressure' && (
                    <div
                      aria-hidden="true"
                      className="relative h-1.5 w-full rounded-full bg-slate-100"
                    >
                      <span
                        className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-2.5 w-2.5 rounded-full bg-sky-700 ring-2 ring-white"
                        style={{ left: `${pressurePct}%` }}
                      />
                    </div>
                  )}

                  {metric.key === 'visibility' && (
                    <div
                      aria-hidden="true"
                      className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden"
                    >
                      <div
                        className="h-full rounded-full bg-emerald-600/80 transition-all duration-300"
                        style={{ width: `${visibilityPct}%` }}
                      />
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {activeMetric && (
        <div
          role="region"
          aria-label={`${activeMetric.label} details`}
          className="surface-card rounded-2xl px-5 py-3.5 flex items-center justify-between gap-4 text-xs sm:text-sm text-slate-700"
        >
          <p>
            <span className="font-semibold text-slate-900">
              {activeMetric.label}:
            </span>{' '}
            {activeMetric.insight}
          </p>
          <button
            type="button"
            onClick={() => setSelectedMetric(null)}
            className="text-xs font-semibold text-sky-700 hover:text-sky-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Hide note
          </button>
        </div>
      )}
    </section>
  );
}
