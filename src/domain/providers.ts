/** Provider identifiers and parsing rules. */

import { ConfigError } from "./errors.ts";
import type { ProviderId } from "./weather.ts";

export function parseProvider(value: string | null | undefined): ProviderId | null {
  if (value === null || value === undefined || value.trim() === "") {
    return null;
  }
  const normalized = value.trim().toLowerCase();
  if (normalized === "open-meteo" || normalized === "openmeteo" || normalized === "open_meteo") {
    return "open-meteo";
  }
  if (
    normalized === "openweather" ||
    normalized === "openweathermap" ||
    normalized === "open-weather" ||
    normalized === "owm"
  ) {
    return "openweather";
  }
  throw new ConfigError(
    `Unknown provider "${value}". Use "open-meteo" or "openweather".`,
  );
}
