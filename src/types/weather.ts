export type WeatherUnit = 'metric' | 'imperial';

export interface OwmForecastEntry {
  dt: number;
  main: {
    temp: number;
    feels_like: number;
    temp_min: number;
    temp_max: number;
    pressure: number;
    humidity: number;
  };
  weather: Array<{
    id: number;
    main: string;
    description: string;
    icon: string;
  }>;
  clouds: {
    all: number;
  };
  wind: {
    speed: number;
    deg: number;
  };
  pop?: number;
}

export interface CurrentWeather {
  city: string;
  country: string;
  lat: number;
  lon: number;
  observedAt: number;
  timezoneOffset: number;
  temp: number;
  feelsLike: number;
  tempMin: number;
  tempMax: number;
  humidity: number;
  pressure: number;
  visibilityMeters: number;
  windSpeed: number;
  windDeg: number;
  cloudiness: number;
  sunrise: number;
  sunset: number;
  conditionMain: string;
  conditionDescription: string;
  icon: string;
}

export interface HourlyForecastItem {
  dt: number;
  timeLabel: string;
  temp: number;
  feelsLike: number;
  humidity: number;
  windSpeed: number;
  precipChance: number;
  conditionMain: string;
  conditionDescription: string;
  icon: string;
}

export interface DailyForecastItem {
  dateKey: string;
  dayLabel: string;
  dateLabel: string;
  tempMin: number;
  tempMax: number;
  humidity: number;
  windSpeed: number;
  precipChance: number;
  conditionMain: string;
  conditionDescription: string;
  icon: string;
  hourlySlots: HourlyForecastItem[];
}

export interface WeatherDashboardData {
  source: 'live' | 'preview';
  units: WeatherUnit;
  current: CurrentWeather;
  daily: DailyForecastItem[];
  hourly: HourlyForecastItem[];
}
