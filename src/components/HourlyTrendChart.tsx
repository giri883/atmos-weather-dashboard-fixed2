import type { HourlyForecastItem, WeatherUnit } from '../types/weather.ts';
import { formatSpeedUnit, formatTempUnit } from '../utils/weatherUtils.ts';
import { WeatherIcon } from './WeatherIcon.tsx';

interface HourlyTrendChartProps {
  slots: HourlyForecastItem[];
  selectedIndex: number;
  onSelectIndex: (index: number) => void;
  units: WeatherUnit;
}

function buildSmoothSplinePath(
  points: Array<{ x: number; y: number }>,
): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  let path = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(i - 1, 0)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(i + 2, points.length - 1)];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    path += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return path;
}

export function HourlyTrendChart({
  slots,
  selectedIndex,
  onSelectIndex,
  units,
}: HourlyTrendChartProps) {
  if (slots.length === 0) {
    return null;
  }

  const tempUnit = formatTempUnit(units);
  const speedUnit = formatSpeedUnit(units);
  const safeIndex = Math.min(selectedIndex, slots.length - 1);
  const activeSlot = slots[safeIndex];

  const temps = slots.map((s) => s.temp);
  const minT = Math.min(...temps);
  const maxT = Math.max(...temps);
  const span = Math.max(maxT - minT, 4);

  const width = 760;
  const height = 156;
  const padX = 44;
  const topY = 28;
  const bottomY = 116;
  const usableH = bottomY - topY;
  const stepX =
    slots.length > 1 ? (width - padX * 2) / (slots.length - 1) : 0;

  const points = slots.map((slot, i) => {
    const x = slots.length === 1 ? width / 2 : padX + i * stepX;
    const ratio = (slot.temp - minT) / span;
    const y = bottomY - ratio * usableH;
    return { x, y, slot };
  });

  const splinePath = buildSmoothSplinePath(points);
  const areaPath =
    points.length > 1
      ? `${splinePath} L ${points[points.length - 1].x.toFixed(1)} ${bottomY + 14} L ${points[0].x.toFixed(1)} ${bottomY + 14} Z`
      : '';

  return (
    <div className="surface-card rounded-2xl p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3.5 border-b border-slate-100">
        <div className="flex items-center gap-3.5">
          <WeatherIcon
            icon={activeSlot.icon}
            label={activeSlot.conditionDescription}
            size={36}
          />
          <div>
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                {activeSlot.timeLabel}
              </span>
              <span className="text-sm font-medium text-slate-700">
                {activeSlot.conditionDescription}
              </span>
            </div>
            <p className="text-xs text-slate-500 tabular-nums">
              Feels like {activeSlot.feelsLike}
              {tempUnit} · Humidity {activeSlot.humidity}% · Wind{' '}
              {activeSlot.windSpeed} {speedUnit}
            </p>
          </div>
        </div>
        <div className="flex items-baseline gap-3 self-start sm:self-center tabular-nums">
          <span className="font-mono text-2xl font-bold text-slate-900">
            {activeSlot.temp}
            {tempUnit}
          </span>
          <span className="text-xs font-medium text-sky-700">
            {activeSlot.precipChance}% rain
          </span>
        </div>
      </div>

      <div className="w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-36 sm:h-40 select-none"
          role="img"
          aria-label="Interactive hourly temperature and precipitation chart"
        >
          <defs>
            <linearGradient id="tempAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0284C7" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#0284C7" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          <line
            x1={padX - 16}
            y1={topY}
            x2={width - padX + 16}
            y2={topY}
            stroke="#F1F5F9"
            strokeWidth="1"
          />
          <line
            x1={padX - 16}
            y1={(topY + bottomY) / 2}
            x2={width - padX + 16}
            y2={(topY + bottomY) / 2}
            stroke="#F8FAFC"
            strokeWidth="1"
          />
          <line
            x1={padX - 16}
            y1={bottomY + 14}
            x2={width - padX + 16}
            y2={bottomY + 14}
            stroke="#E2E8F0"
            strokeWidth="1"
          />

          {points.map((p, idx) => {
            const barH = Math.max(2, (p.slot.precipChance / 100) * 34);
            const isActive = idx === safeIndex;
            return (
              <rect
                key={`bar-${p.slot.dt}`}
                x={p.x - 10}
                y={bottomY + 14 - barH}
                width={20}
                height={barH}
                rx={3}
                fill={isActive ? '#0284C7' : '#BAE6FD'}
                opacity={isActive ? 0.5 : 0.35}
              />
            );
          })}

          {areaPath && <path d={areaPath} fill="url(#tempAreaGrad)" />}

          {points.length > 1 && (
            <path
              d={splinePath}
              fill="none"
              stroke="#0284C7"
              strokeWidth="2.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {points.map((p, idx) => {
            const isActive = idx === safeIndex;
            return (
              <g
                key={p.slot.dt}
                onMouseEnter={() => onSelectIndex(idx)}
                onClick={() => onSelectIndex(idx)}
                className="cursor-pointer"
              >
                <rect
                  x={p.x - 28}
                  y={0}
                  width={56}
                  height={height}
                  fill="transparent"
                />
                {isActive && (
                  <line
                    x1={p.x}
                    y1={p.y}
                    x2={p.x}
                    y2={bottomY + 14}
                    stroke="#0284C7"
                    strokeWidth="1.5"
                    strokeDasharray="3 3"
                  />
                )}
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={isActive ? 6 : 4}
                  fill={isActive ? '#0369A1' : '#FFFFFF'}
                  stroke="#0284C7"
                  strokeWidth={isActive ? 2.5 : 2}
                />
                <text
                  x={p.x}
                  y={p.y - 12}
                  textAnchor="middle"
                  className={`font-mono text-[12px] ${
                    isActive
                      ? 'fill-slate-900 font-semibold'
                      : 'fill-slate-600 font-medium'
                  }`}
                >
                  {p.slot.temp}°
                </text>
                <text
                  x={p.x}
                  y={height - 6}
                  textAnchor="middle"
                  className={`font-mono text-[11px] ${
                    isActive
                      ? 'fill-sky-700 font-semibold'
                      : 'fill-slate-500 font-normal'
                  }`}
                >
                  {p.slot.timeLabel}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
