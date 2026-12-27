/** Domain models and formatting rules for weather data. */

export type TemperatureUnit = "celsius" | "fahrenheit";

export type ProviderId = "open-meteo" | "openweather";

export interface Location {
  readonly name: string;
  readonly country: string;
  readonly countryCode: string;
  readonly latitude: number;
  readonly longitude: number;
  readonly timezone: string | null;
}

export interface DailyForecast {
  readonly date: string;
  readonly weatherCode: number;
  readonly temperatureMax: number;
  readonly temperatureMin: number;
}

export interface WeatherCondition {
  readonly code: number | null;
  readonly label: string;
  readonly icon: string;
}

export interface WeatherReport {
  readonly provider: ProviderId;
  readonly location: Location;
  readonly observedAt: string;
  readonly temperature: number;
  readonly apparentTemperature: number | null;
  readonly humidity: number | null;
  readonly windSpeedKmh: number | null;
  readonly condition: WeatherCondition;
  readonly isDay: boolean;
  readonly unit: TemperatureUnit;
  readonly daily: readonly DailyForecast[];
}

export function unitSymbol(unit: TemperatureUnit): string {
  return unit === "fahrenheit" ? "\u00b0F" : "\u00b0C";
}

export function formatTemperature(value: number, unit: TemperatureUnit): string {
  const rounded = Math.round(value * 10) / 10;
  return `${rounded}${unitSymbol(unit)}`;
}
