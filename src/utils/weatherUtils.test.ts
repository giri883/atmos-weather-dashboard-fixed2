import test from 'node:test';
import assert from 'node:assert/strict';
import {
  aggregateFiveDayForecast,
  extractUpcomingHourly,
  formatLocalTime,
  formatWindDirection,
  removeRecentCity,
  updateRecentCities,
  validateCityQuery,
} from './weatherUtils.ts';
import type { OwmForecastEntry } from '../types/weather.ts';

test('validateCityQuery rejects empty and invalid inputs', () => {
  assert.equal(validateCityQuery('   ').valid, false);
  assert.equal(validateCityQuery('A').valid, false);
  assert.equal(validateCityQuery('<script>').valid, false);

  const validResult = validateCityQuery('  San   Francisco, US ');
  assert.equal(validResult.valid, true);
  assert.equal(validResult.normalized, 'San Francisco, US');
});

test('updateRecentCities deduplicates case-insensitively and limits to 5', () => {
  let history: string[] = [];
  for (const city of ['Tokyo', 'London', 'Paris', 'New York', 'Sydney']) {
    history = updateRecentCities(history, city, 5);
  }
  assert.deepEqual(history, ['Sydney', 'New York', 'Paris', 'London', 'Tokyo']);

  // Searching an existing city moves it to the front without duplicating
  history = updateRecentCities(history, 'london', 5);
  assert.deepEqual(history, ['london', 'Sydney', 'New York', 'Paris', 'Tokyo']);

  // Adding a 6th distinct city evicts the oldest
  history = updateRecentCities(history, 'Berlin', 5);
  assert.deepEqual(history, ['Berlin', 'london', 'Sydney', 'New York', 'Paris']);

  // Removing a city works case-insensitively
  history = removeRecentCity(history, 'LONDON');
  assert.deepEqual(history, ['Berlin', 'Sydney', 'New York', 'Paris']);
});

test('aggregateFiveDayForecast groups 3-hour entries into 5 daily summaries', () => {
  const baseDay = Date.UTC(2026, 11, 14, 0, 0, 0) / 1000;
  const entries: OwmForecastEntry[] = [];

  // Create entries for today (day 0) + next 5 days (days 1..5)
  for (let day = 0; day <= 5; day++) {
    for (const hour of [6, 12, 18]) {
      entries.push({
        dt: baseDay + day * 86400 + hour * 3600,
        main: {
          temp: 10 + day + (hour === 12 ? 4 : 0),
          feels_like: 10 + day,
          temp_min: 8 + day,
          temp_max: 14 + day,
          pressure: 1015,
          humidity: 60 + day,
        },
        weather: [
          {
            id: day % 2 === 0 ? 800 : 500,
            main: day % 2 === 0 ? 'Clear' : 'Rain',
            description: day % 2 === 0 ? 'clear sky' : 'light rain',
            icon: day % 2 === 0 ? '01d' : '10d',
          },
        ],
        clouds: { all: day % 2 === 0 ? 10 : 75 },
        wind: { speed: 3.5 + day * 0.5, deg: 180 },
        pop: day % 2 === 0 ? 0.05 : 0.65,
      });
    }
  }

  const daily = aggregateFiveDayForecast(entries, 0, baseDay + 3600);
  assert.equal(daily.length, 5);
  assert.equal(daily[0].dateKey, '2026-12-15');
  assert.equal(daily[0].tempMin, 9);
  assert.equal(daily[0].tempMax, 15);
  assert.equal(daily[0].precipChance, 65);
  assert.equal(daily[0].conditionMain, 'Rain');
  assert.equal(daily[0].hourlySlots.length, 3);
  assert.equal(daily[0].hourlySlots[1].timeLabel, '12:00 PM');
  assert.equal(daily[4].dateKey, '2026-12-19');

  const hourly = extractUpcomingHourly(entries, 0, 4);
  assert.equal(hourly.length, 4);
  assert.equal(hourly[0].timeLabel, '6:00 AM');
  assert.equal(hourly[0].humidity, 60);
});

test('formatLocalTime and formatWindDirection compute accurate values', () => {
  const noonUtc = Date.UTC(2026, 11, 14, 12, 30, 0) / 1000;
  assert.equal(formatLocalTime(noonUtc, 0), '12:30 PM');
  assert.equal(formatLocalTime(noonUtc, -8 * 3600), '4:30 AM');
  assert.equal(formatWindDirection(0), 'N');
  assert.equal(formatWindDirection(90), 'E');
  assert.equal(formatWindDirection(225), 'SW');
  assert.equal(formatWindDirection(355), 'N');
});
