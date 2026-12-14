import { ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import type {
  DailyForecastItem,
  HourlyForecastItem,
  WeatherUnit,
} from '../types/weather.ts';
import { formatSpeedUnit, formatTempUnit } from '../utils/weatherUtils.ts';
import { HourlyTrendChart } from './HourlyTrendChart.tsx';
import { WeatherIcon } from './WeatherIcon.tsx';

interface ForecastSectionProps {
  daily: DailyForecastItem[];
  hourly: HourlyForecastItem[];
  units: WeatherUnit;
}

export function ForecastSection({
  daily,
  hourly,
  units,
}: ForecastSectionProps) {
  const [selectedDayKey, setSelectedDayKey] = useState<string>('upcoming');
  const [selectedSlotIndex, setSelectedSlotIndex] = useState<number>(0);

  const tempUnit = formatTempUnit(units);
  const speedUnit = formatSpeedUnit(units);

  useEffect(() => {
    setSelectedDayKey('upcoming');
    setSelectedSlotIndex(0);
  }, [daily, hourly]);

  const weekMin =
    daily.length > 0 ? Math.min(...daily.map((d) => d.tempMin)) : 0;
  const weekMax =
    daily.length > 0 ? Math.max(...daily.map((d) => d.tempMax)) : 1;
  const weekSpan = Math.max(weekMax - weekMin, 1);

  const selectedDay = daily.find((d) => d.dateKey === selectedDayKey) ?? null;
  const activeSlots =
    selectedDay && selectedDay.hourlySlots.length > 0
      ? selectedDay.hourlySlots
      : hourly;

  const activeTitle = selectedDay
    ? `${selectedDay.dayLabel}, ${selectedDay.dateLabel}`
    : 'Next 18 Hours';

  const handleSelectDay = (dateKey: string) => {
    setSelectedDayKey((prev) => (prev === dateKey ? 'upcoming' : dateKey));
    setSelectedSlotIndex(0);
  };

  return (
    <div className="space-y-6">
      <section aria-labelledby="five-day-forecast-heading">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 mb-3">
          <h2
            id="five-day-forecast-heading"
            className="text-lg font-semibold text-slate-900"
          >
            5-Day Forecast
          </h2>
          <span className="text-xs text-slate-500">
            Click any day card to inspect its 3-hour forecast
          </span>
        </div>

        <div
          data-testid="five-day-grid"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4"
        >
          {daily.map((day) => {
            const isSelected = selectedDayKey === day.dateKey;
            const leftPct = ((day.tempMin - weekMin) / weekSpan) * 100;
            const widthPct = Math.max(
              14,
              ((day.tempMax - day.tempMin) / weekSpan) * 100,
            );

            return (
              <button
                key={day.dateKey}
                type="button"
                onClick={() => handleSelectDay(day.dateKey)}
                aria-pressed={isSelected}
                className={`text-left rounded-2xl p-5 flex flex-col justify-between gap-4 transition-all duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 active:scale-[0.99] ${
                  isSelected
                    ? 'bg-sky-50/85 border border-sky-600 ring-1 ring-sky-600/20 shadow-sm'
                    : 'surface-card hover:-translate-y-0.5 hover:border-sky-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2 w-full">
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">
                      {day.dayLabel}
                    </h3>
                    <p className="text-xs text-slate-500">{day.dateLabel}</p>
                  </div>
                  <WeatherIcon
                    icon={day.icon}
                    label={day.conditionDescription}
                    size={36}
                  />
                </div>

                <div className="w-full space-y-2.5">
                  <p className="text-sm font-medium text-slate-700">
                    {day.conditionDescription}
                  </p>
                  <div className="flex items-center gap-2.5 tabular-nums">
                    <span className="font-mono text-xs font-medium text-slate-500 w-7">
                      {day.tempMin}°
                    </span>
                    <div
                      aria-hidden="true"
                      className="relative flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden"
                    >
                      <div
                        className="absolute inset-y-0 rounded-full"
                        style={{
                          left: `${leftPct}%`,
                          width: `${Math.min(100 - leftPct, widthPct)}%`,
                          background:
                            'linear-gradient(90deg, #0284C7 0%, #F59E0B 100%)',
                        }}
                      />
                    </div>
                    <span className="font-mono text-base font-semibold text-slate-900 w-8 text-right">
                      {day.tempMax}°
                    </span>
                  </div>
                </div>

                <div className="w-full pt-3 border-t border-slate-100 space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-slate-500 tabular-nums">
                    <span>Rain {day.precipChance}%</span>
                    <span>
                      Wind {day.windSpeed} {speedUnit}
                    </span>
                  </div>
                  <div
                    className={`flex items-center justify-between text-xs font-medium ${
                      isSelected ? 'text-sky-700' : 'text-slate-500'
                    }`}
                  >
                    <span>
                      {isSelected ? 'Viewing hourly' : 'Inspect hours'}
                    </span>
                    <ChevronRight
                      aria-hidden="true"
                      className={`h-3.5 w-3.5 transition-transform duration-150 ${
                        isSelected ? 'rotate-90 text-sky-700' : ''
                      }`}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {activeSlots.length > 0 && (
        <section aria-labelledby="hourly-forecast-heading" className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2
                id="hourly-forecast-heading"
                className="text-lg font-semibold text-slate-900"
              >
                {activeTitle} Outlook
              </h2>
              <p className="text-xs text-slate-500">
                Hover or click any 3-hour interval to inspect conditions
              </p>
            </div>

            <div
              role="group"
              aria-label="Hourly forecast timeframe"
              className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-200/75 border border-slate-200/90 self-start sm:self-auto"
            >
              <button
                type="button"
                onClick={() => {
                  setSelectedDayKey('upcoming');
                  setSelectedSlotIndex(0);
                }}
                aria-pressed={selectedDayKey === 'upcoming'}
                className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 ${
                  selectedDayKey === 'upcoming'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Next 18h
              </button>
              {daily.map((day) => (
                <button
                  key={`tab-${day.dateKey}`}
                  type="button"
                  onClick={() => {
                    setSelectedDayKey(day.dateKey);
                    setSelectedSlotIndex(0);
                  }}
                  aria-pressed={selectedDayKey === day.dateKey}
                  className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 ${
                    selectedDayKey === day.dateKey
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {day.dayLabel}
                </button>
              ))}
            </div>
          </div>

          <HourlyTrendChart
            slots={activeSlots}
            selectedIndex={selectedSlotIndex}
            onSelectIndex={setSelectedSlotIndex}
            units={units}
          />

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {activeSlots.map((slot, index) => {
              const isActive = index === selectedSlotIndex;
              return (
                <button
                  key={slot.dt}
                  type="button"
                  onClick={() => setSelectedSlotIndex(index)}
                  onMouseEnter={() => setSelectedSlotIndex(index)}
                  aria-pressed={isActive}
                  className={`text-left rounded-2xl p-3.5 flex flex-col items-start justify-between gap-2.5 transition-all duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 ${
                    isActive
                      ? 'bg-sky-50/85 border border-sky-600 ring-1 ring-sky-600/20 shadow-xs'
                      : 'surface-card hover:border-sky-300 hover:-translate-y-0.5'
                  }`}
                >
                  <span className="font-mono text-xs font-medium text-slate-500 tabular-nums">
                    {slot.timeLabel}
                  </span>
                  <div className="flex items-center justify-between w-full">
                    <WeatherIcon
                      icon={slot.icon}
                      label={slot.conditionMain}
                      size={30}
                    />
                    <span className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
                      {slot.temp}
                      {tempUnit}
                    </span>
                  </div>
                  <span className="text-xs text-slate-500 tabular-nums">
                    {slot.conditionMain} · {slot.precipChance}% rain
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
