/** Human-readable labels and icons for weather condition codes. */

import type { WeatherCondition } from "./weather.ts";

interface CodeInfo {
  readonly label: string;
  readonly icon: string;
}

const WMO_CODES: Readonly<Record<number, CodeInfo>> = {
  0: { label: "Clear sky", icon: "\u2600\ufe0f" },
  1: { label: "Mainly clear", icon: "\ud83c\udf24\ufe0f" },
  2: { label: "Partly cloudy", icon: "\u26c5" },
  3: { label: "Overcast", icon: "\u2601\ufe0f" },
  45: { label: "Fog", icon: "\ud83c\udf2b\ufe0f" },
  48: { label: "Rime fog", icon: "\ud83c\udf2b\ufe0f" },
  51: { label: "Light drizzle", icon: "\ud83c\udf26\ufe0f" },
  53: { label: "Drizzle", icon: "\ud83c\udf26\ufe0f" },
  55: { label: "Dense drizzle", icon: "\ud83c\udf27\ufe0f" },
  56: { label: "Freezing drizzle", icon: "\ud83c\udf27\ufe0f" },
  57: { label: "Freezing drizzle", icon: "\ud83c\udf27\ufe0f" },
  61: { label: "Slight rain", icon: "\ud83c\udf26\ufe0f" },
  63: { label: "Rain", icon: "\ud83c\udf27\ufe0f" },
  65: { label: "Heavy rain", icon: "\ud83c\udf27\ufe0f" },
  66: { label: "Freezing rain", icon: "\ud83c\udf27\ufe0f" },
  67: { label: "Freezing rain", icon: "\ud83c\udf27\ufe0f" },
  71: { label: "Slight snow", icon: "\ud83c\udf28\ufe0f" },
  73: { label: "Snow", icon: "\ud83c\udf28\ufe0f" },
  75: { label: "Heavy snow", icon: "\u2744\ufe0f" },
  77: { label: "Snow grains", icon: "\u2744\ufe0f" },
  80: { label: "Slight showers", icon: "\ud83c\udf26\ufe0f" },
  81: { label: "Showers", icon: "\ud83c\udf27\ufe0f" },
  82: { label: "Violent showers", icon: "\u26c8\ufe0f" },
  85: { label: "Snow showers", icon: "\ud83c\udf28\ufe0f" },
  86: { label: "Heavy snow showers", icon: "\ud83c\udf28\ufe0f" },
  95: { label: "Thunderstorm", icon: "\u26c8\ufe0f" },
  96: { label: "Thunderstorm with hail", icon: "\u26c8\ufe0f" },
  99: { label: "Thunderstorm with hail", icon: "\u26c8\ufe0f" },
};

/** Describe a WMO weather code returned by Open-Meteo. */
export function describeWeatherCode(code: number, isDay = true): WeatherCondition {
  const info = WMO_CODES[code];
  if (info === undefined) {
    return { code, label: `Weather code ${code}`, icon: "\ud83c\udf21\ufe0f" };
  }
  if (code === 0 && !isDay) {
    return { code, label: info.label, icon: "\ud83c\udf19" };
  }
  return { code, label: info.label, icon: info.icon };
}

/** Map an OpenWeatherMap icon code (for example "10d") to an emoji. */
export function iconForOpenWeather(iconCode: string): string {
  const prefix = iconCode.slice(0, 2);
  const isNight = iconCode.endsWith("n");
  switch (prefix) {
    case "01":
      return isNight ? "\ud83c\udf19" : "\u2600\ufe0f";
    case "02":
      return isNight ? "\u2601\ufe0f" : "\ud83c\udf24\ufe0f";
    case "03":
      return "\u26c5";
    case "04":
      return "\u2601\ufe0f";
    case "09":
      return "\ud83c\udf27\ufe0f";
    case "10":
      return "\ud83c\udf26\ufe0f";
    case "11":
      return "\u26c8\ufe0f";
    case "13":
      return "\u2744\ufe0f";
    case "50":
      return "\ud83c\udf2b\ufe0f";
    default:
      return "\ud83c\udf21\ufe0f";
  }
}

/** Build a condition from an OpenWeatherMap observation. */
export function openWeatherCondition(description: string, iconCode: string): WeatherCondition {
  const trimmed = description.trim();
  const label = trimmed.length > 0 ? trimmed.charAt(0).toUpperCase() + trimmed.slice(1) : "Current weather";
  return { code: null, label, icon: iconForOpenWeather(iconCode) };
}
